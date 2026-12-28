import { randomUUID } from "node:crypto";
import { DeleteObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { NextResponse } from "next/server";
import type { CoursePostRouteContext, PostAttachment, ValidatedPostAttachment } from "../../../../../../lib/types";
import { validatePostAttachments } from "../../../../../../lib/post-attachment-validation";
import { POST_ATTACHMENT_BUCKET, POST_CREATION_LIMITS } from "../../../../../../lib/post-attachments";
import { createClient } from "../../../../../../lib/supabase/server";
import { createAdminClient } from "../../../../../../lib/supabase/admin";

function fail(error: string, status: number) {
  return NextResponse.json({ error }, { status });
}

function cleanTitle(value: string) {
  return value
    .normalize("NFC")
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function cleanContent(value: string) {
  return value
    .normalize("NFC")
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "")
    .trim();
}

export async function PATCH(request: Request, context: CoursePostRouteContext) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user || user.is_anonymous) {
      return fail("You must be logged in to edit a thread.", 401);
    }

    const { id, postId } = await context.params;
    if (!/^\d+$/.test(id) || !Number.isSafeInteger(Number(id)) || Number(id) <= 0) {
      return fail("Thread not found.", 404);
    }
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(postId)) {
      return fail("Thread not found.", 404);
    }

    const { data: post, error: postError } = await supabase
      .from("post")
      .select("id, user_id, attachment, deleted_at")
      .eq("id", postId)
      .eq("course_id", Number(id))
      .maybeSingle();

    if (postError) {
      console.error("Failed to look up thread before editing:", postError.code);
      return fail("Unable to edit the thread right now.", 503);
    }
    if (!post) return fail("Thread not found.", 404);
    if (post.user_id !== user.id) return fail("You can only edit your own threads.", 403);
    if (post.deleted_at) return fail("Deleted threads cannot be edited.", 409);

    if (request.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase() !== "multipart/form-data") {
      return fail("Use a multipart form to edit a thread.", 415);
    }
    const contentLength = Number(request.headers.get("content-length"));
    const requestLimit = POST_CREATION_LIMITS.totalAttachmentBytes + POST_CREATION_LIMITS.contentCharacters + 1_000_000;
    if (Number.isFinite(contentLength) && contentLength > requestLimit) {
      return fail("The thread and attachments are too large.", 413);
    }

    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      return fail("The thread form could not be read.", 400);
    }

    const titleValue = formData.get("title");
    const contentValue = formData.get("content");
    if (typeof titleValue !== "string" || typeof contentValue !== "string") {
      return fail("Title and content are required.", 400);
    }

    const title = cleanTitle(titleValue);
    const content = cleanContent(contentValue);
    if (!title) return fail("Title is required.", 400);
    if (title.length > POST_CREATION_LIMITS.titleCharacters) {
      return fail(`Title must be ${POST_CREATION_LIMITS.titleCharacters} characters or fewer.`, 400);
    }
    if (!content) return fail("Content is required.", 400);
    if (content.length > POST_CREATION_LIMITS.contentCharacters) {
      return fail(`Content must be ${POST_CREATION_LIMITS.contentCharacters} characters or fewer.`, 400);
    }

    const currentAttachments: PostAttachment[] = Array.isArray(post.attachment)
      ? post.attachment.flatMap((attachment: unknown): PostAttachment[] => {
        if (typeof attachment === "string") return [{ url: attachment }];
        return attachment && typeof attachment === "object" ? [attachment as PostAttachment] : [];
      })
      : post.attachment && typeof post.attachment === "object"
        ? [post.attachment as PostAttachment]
        : [];
    let removeIndexes: number[];
    try {
      const parsedIndexes: unknown = JSON.parse(String(formData.get("removeAttachmentIndexes") ?? "[]"));
      if (!Array.isArray(parsedIndexes) || parsedIndexes.some((index) => !Number.isInteger(index) || index < 0 || index >= currentAttachments.length)) {
        return fail("Invalid attachment selection.", 400);
      }
      removeIndexes = [...new Set(parsedIndexes as number[])];
      if (removeIndexes.length !== parsedIndexes.length) return fail("Invalid attachment selection.", 400);
    } catch {
      return fail("Invalid attachment selection.", 400);
    }

    let newAttachments: ValidatedPostAttachment[] | string;
    try {
      newAttachments = await validatePostAttachments(formData.getAll("attachments"));
    } catch {
      return fail("One or more attachment uploads could not be read.", 400);
    }
    if (typeof newAttachments === "string") return fail(newAttachments, 400);

    const keptAttachments = currentAttachments.filter((_, index) => !removeIndexes.includes(index));
    if (keptAttachments.length + newAttachments.length > POST_CREATION_LIMITS.attachmentCount) {
      return fail(`You can attach up to ${POST_CREATION_LIMITS.attachmentCount} files.`, 400);
    }

    let storage: typeof import("../../../../../../lib/supabase/s3") | null = null;
    if (newAttachments.length > 0) {
      try {
        storage = await import("../../../../../../lib/supabase/s3");
      } catch {
        return fail("Attachment storage is unavailable.", 503);
      }
    }

    const uploadedPaths: string[] = [];
    const addedAttachments: PostAttachment[] = [];
    async function cleanUploadedFiles() {
      if (!storage || uploadedPaths.length === 0) return;
      try {
        await Promise.all(uploadedPaths.map((path) => storage?.s3Client.send(new DeleteObjectCommand({
          Bucket: POST_ATTACHMENT_BUCKET,
          Key: path,
        }))));
      } catch (error) {
        console.error("Failed to clean up edited thread attachments:", error);
      }
    }

    try {
      for (const attachment of newAttachments) {
        const path = `${user.id}/${randomUUID()}.${attachment.extension}`;
        if (!storage) throw new Error("Attachment storage is unavailable.");
        await storage.s3Client.send(new PutObjectCommand({
          Bucket: POST_ATTACHMENT_BUCKET,
          Key: path,
          Body: Buffer.from(attachment.bytes),
          CacheControl: "public, max-age=3600",
          ContentType: attachment.contentType,
        }));
        uploadedPaths.push(path);
        const { data: publicUrl } = supabase.storage.from(POST_ATTACHMENT_BUCKET).getPublicUrl(path);
        addedAttachments.push({
          name: attachment.name,
          type: attachment.contentType,
          path,
          bucket: POST_ATTACHMENT_BUCKET,
          url: publicUrl.publicUrl,
        });
      }
    } catch (error) {
      await cleanUploadedFiles();
      console.error("Failed to upload edited thread attachment:", error);
      return fail("Unable to upload attachments. Try again.", 503);
    }

    const { data: updatedPost, error: updateError } = await createAdminClient()
      .from("post")
      .update({
        title,
        content,
        attachment: [...keptAttachments, ...addedAttachments].length > 0 ? [...keptAttachments, ...addedAttachments] : null,
        edited_at: new Date().toISOString(),
      })
      .eq("id", postId)
      .eq("course_id", Number(id))
      .eq("user_id", user.id)
      .is("deleted_at", null)
      .select("id, course_id, user_id, title, content, attachment, created_at, deleted_at, edited_at")
      .maybeSingle();

    if (updateError) {
      await cleanUploadedFiles();
      console.error("Failed to edit thread:", updateError.code);
      return fail("Unable to edit the thread right now.", 503);
    }
    if (!updatedPost) {
      await cleanUploadedFiles();
      return fail("This thread has been deleted and cannot be edited.", 409);
    }

    const removedPaths = currentAttachments
      .filter((_, index) => removeIndexes.includes(index))
      .flatMap((attachment) => {
        const ownsPath = typeof attachment.path === "string" && attachment.path.startsWith(`${user.id}/`);
        const isExpectedBucket = attachment.bucket === POST_ATTACHMENT_BUCKET;
        return ownsPath && isExpectedBucket ? [attachment.path as string] : [];
      });
    if (removedPaths.length > 0) {
      try {
        const { s3Client } = await import("../../../../../../lib/supabase/s3");
        await Promise.all(removedPaths.map((path) => s3Client.send(new DeleteObjectCommand({
          Bucket: POST_ATTACHMENT_BUCKET,
          Key: path,
        }))));
      } catch (error) {
        console.error("Failed to clean up removed thread attachments:", error);
      }
    }

    return NextResponse.json({ post: updatedPost });
  } catch (error) {
    console.error("Unexpected error while editing thread:", error);
    return fail("Unable to edit the thread right now.", 503);
  }
}

export async function DELETE(_request: Request, context: CoursePostRouteContext) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user || user.is_anonymous) {
      return fail("You must be logged in to delete a thread.", 401);
    }

    const { id, postId } = await context.params;
    if (!/^\d+$/.test(id) || !Number.isSafeInteger(Number(id)) || Number(id) <= 0) {
      return fail("Thread not found.", 404);
    }
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(postId)) {
      return fail("Thread not found.", 404);
    }

    const { data: post, error: postError } = await supabase
      .from("post")
      .select("id, user_id, attachment, deleted_at")
      .eq("id", postId)
      .eq("course_id", Number(id))
      .maybeSingle();

    if (postError) {
      console.error("Failed to look up thread before deletion:", postError.code);
      return fail("Unable to delete the thread right now.", 503);
    }
    if (!post) return fail("Thread not found.", 404);
    if (post.user_id !== user.id) return fail("You can only delete your own threads.", 403);
    if (post.deleted_at) return fail("This thread has already been deleted.", 409);

    const admin = createAdminClient();
    const { count: commentCount, error: commentError } = await admin
      .from("comment")
      .select("id", { count: "exact", head: true })
      .eq("post_id", postId);

    if (commentError) {
      console.error("Failed to check thread comments before deletion:", commentError.code);
      return fail("Unable to delete the thread right now.", 503);
    }

    let deleted = false;
    if (commentCount === 0) {
      const { data: removedPost, error: deleteError } = await admin
        .from("post")
        .delete()
        .eq("id", postId)
        .eq("course_id", Number(id))
        .eq("user_id", user.id)
        .is("deleted_at", null)
        .select("id")
        .maybeSingle();

      if (deleteError) {
        console.error("Failed to remove thread without comments:", deleteError.code);
        return fail("Unable to delete the thread right now.", 503);
      }
      if (!removedPost) return fail("This thread has already been deleted.", 409);
      deleted = true;
    } else {
      const { data: updatedPost, error: updateError } = await admin
        .from("post")
        .update({ title: "[deleted]", content: "[deleted]", attachment: null, deleted_at: new Date().toISOString() })
        .eq("id", postId)
        .eq("course_id", Number(id))
        .eq("user_id", user.id)
        .is("deleted_at", null)
        .select("id")
        .maybeSingle();

      if (updateError) {
        console.error("Failed to soft-delete thread:", updateError.code);
        return fail("Unable to delete the thread right now.", 503);
      }
      if (!updatedPost) return fail("This thread has already been deleted.", 409);
    }

    const attachments = Array.isArray(post.attachment)
      ? post.attachment.filter((item: unknown): item is PostAttachment => Boolean(item) && typeof item === "object")
      : post.attachment && typeof post.attachment === "object" ? [post.attachment as PostAttachment] : [];
    const ownedPaths = attachments.flatMap((attachment) =>
      typeof attachment.path === "string" && attachment.path.startsWith(`${user.id}/`) && attachment.bucket === POST_ATTACHMENT_BUCKET
        ? [attachment.path]
        : [],
    );
    if (ownedPaths.length > 0) {
      try {
        const { s3Client } = await import("../../../../../../lib/supabase/s3");
        await Promise.all(ownedPaths.map((path) => s3Client.send(new DeleteObjectCommand({ Bucket: POST_ATTACHMENT_BUCKET, Key: path }))));
      } catch (error) {
        console.error("Failed to clean up deleted thread attachments:", error);
      }
    }

    return NextResponse.json({ deleted });
  } catch (error) {
    console.error("Unexpected error while deleting thread:", error);
    return fail("Unable to delete the thread right now.", 503);
  }
}
