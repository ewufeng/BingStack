import { randomUUID } from "node:crypto";
import { DeleteObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { NextResponse } from "next/server";
import type { CoursePostsRouteContext, PostAttachment, ValidatedPostAttachment } from "../../../../../lib/types";
import { validatePostAttachments } from "../../../../../lib/post-attachment-validation";
import {
  POST_ATTACHMENT_BUCKET,
  POST_CREATION_LIMITS,
} from "../../../../../lib/post-attachments";
import { createClient } from "../../../../../lib/supabase/server";
import { createAdminClient } from "../../../../../lib/supabase/admin";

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

export async function POST(request: Request, context: CoursePostsRouteContext) {
  try {
    return await createPost(request, context);
  } catch (error) {
    console.error("Unexpected error while creating course post:", error);
    return fail("Unable to create the post right now.", 503);
  }
}

async function createPost(request: Request, context: CoursePostsRouteContext) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user || user.is_anonymous) return fail("You must be logged in to create a post.", 401);

  const { id } = await context.params;
  if (!/^\d+$/.test(id) || !Number.isSafeInteger(Number(id)) || Number(id) <= 0) {
    return fail("Course not found.", 404);
  }
  const courseId = Number(id);
  const { data: course, error: courseError } = await supabase
    .from("course")
    .select("id")
    .eq("id", courseId)
    .maybeSingle();
  if (courseError) {
    console.error("Failed to check course before post creation:", courseError.code);
    return fail("Unable to create the post right now.", 503);
  }
  if (!course) return fail("Course not found.", 404);

  const contentType = request.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase();
  if (contentType !== "multipart/form-data") {
    return fail("Use a multipart form to create a post.", 415);
  }
  const contentLength = Number(request.headers.get("content-length"));
  const requestLimit = POST_CREATION_LIMITS.totalAttachmentBytes + POST_CREATION_LIMITS.contentCharacters + 1_000_000;
  if (Number.isFinite(contentLength) && contentLength > requestLimit) {
    return fail("The post and attachments are too large.", 413);
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return fail("The post form could not be read.", 400);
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

  let attachments: ValidatedPostAttachment[] | string;
  try {
    attachments = await validatePostAttachments(formData.getAll("attachments"));
  } catch {
    return fail("One or more attachments could not be read.", 400);
  }
  if (typeof attachments === "string") return fail(attachments, 400);

  let storage: typeof import("../../../../../lib/supabase/s3") | null = null;
  if (attachments.length > 0) {
    try {
      storage = await import("../../../../../lib/supabase/s3");
    } catch {
      return fail("Attachment storage is unavailable.", 503);
    }
  }

  const uploadedPaths: string[] = [];
  const attachmentRecords: PostAttachment[] = [];
  async function cleanupUploadedFiles() {
    if (uploadedPaths.length === 0 || !storage) return;
    try {
      await Promise.all(uploadedPaths.map((path) => storage?.s3Client.send(new DeleteObjectCommand({
        Bucket: POST_ATTACHMENT_BUCKET,
        Key: path,
      }))));
    } catch (error) {
      console.error("Failed to clean up post attachments:", error);
    }
  }

  try {
    for (const attachment of attachments) {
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
      attachmentRecords.push({
        name: attachment.name,
        type: attachment.contentType,
        path,
        bucket: POST_ATTACHMENT_BUCKET,
        url: publicUrl.publicUrl,
      });
    }
  } catch (error) {
    await cleanupUploadedFiles();
    console.error("Failed to upload post attachment:", error);
    return fail("Unable to upload attachments. Try again.", 503);
  }

  try {
    const { data: post, error: postError } = await createAdminClient()
      .from("post")
      .insert({
        course_id: courseId,
        user_id: user.id,
        title,
        content,
        attachment: attachmentRecords.length > 0 ? attachmentRecords : null,
      })
      .select("id, course_id, user_id, title, content, attachment, created_at, deleted_at, edited_at")
      .single();

    if (postError) {
      await cleanupUploadedFiles();
      console.error("Failed to create course post:", postError.code);
      return fail("Unable to create the post right now.", postError.code === "23503" ? 404 : 503);
    }

    return NextResponse.json({ post }, { status: 201 });
  } catch (error) {
    await cleanupUploadedFiles();
    console.error("Failed to create course post:", error);
    return fail("Unable to create the post right now.", 503);
  }
}
