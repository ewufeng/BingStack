import { randomUUID } from "node:crypto";
import { DeleteObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { NextResponse } from "next/server";
import type { CoursePostsRouteContext, PostAttachment, PostAttachmentMimeType, ValidatedPostAttachment } from "../../../../../lib/types";
import {
  POST_ATTACHMENT_BUCKET,
  POST_ATTACHMENT_MIME_EXTENSIONS,
  POST_CREATION_LIMITS,
} from "../../../../../lib/post-attachments";
import { createClient } from "../../../../../lib/supabase/server";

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

function detectMimeType(bytes: Uint8Array): PostAttachmentMimeType | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 && bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a) return "image/png";
  if (bytes.length >= 6) {
    const signature = new TextDecoder().decode(bytes.subarray(0, 6));
    if (signature === "GIF87a" || signature === "GIF89a") return "image/gif";
  }
  if (bytes.length >= 12) {
    const header = new TextDecoder().decode(bytes.subarray(0, 4));
    const format = new TextDecoder().decode(bytes.subarray(8, 12));
    if (header === "RIFF" && format === "WEBP") return "image/webp";
  }
  if (bytes.length >= 5 && new TextDecoder().decode(bytes.subarray(0, 5)) === "%PDF-") return "application/pdf";
  return null;
}

function safeAttachmentName(name: string, extension: string) {
  const cleaned = name
    .normalize("NFC")
    .replace(/[\\/\u0000-\u001f\u007f]/g, "_")
    .trim()
    .slice(0, 120);
  return cleaned || `attachment.${extension}`;
}

async function validateAttachments(formData: FormData): Promise<ValidatedPostAttachment[] | string> {
  const entries = formData.getAll("attachments");
  const files = entries.filter((entry): entry is File => entry instanceof File && entry.name.length > 0);
  if (entries.some((entry) => !(entry instanceof File))) {
    return "Invalid attachment upload.";
  }
  if (files.length > POST_CREATION_LIMITS.attachmentCount) {
    return `You can attach up to ${POST_CREATION_LIMITS.attachmentCount} files.`;
  }

  const validated: ValidatedPostAttachment[] = [];
  let totalBytes = 0;

  for (const file of files) {
    if (file.size === 0) return "Attachments cannot be empty.";
    if (file.size > POST_CREATION_LIMITS.attachmentBytes) {
      return `Each attachment must be ${POST_CREATION_LIMITS.attachmentBytes / (1024 * 1024)} MB or smaller.`;
    }
    totalBytes += file.size;
    if (totalBytes > POST_CREATION_LIMITS.totalAttachmentBytes) {
      return `Attachments must total ${POST_CREATION_LIMITS.totalAttachmentBytes / (1024 * 1024)} MB or less.`;
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    const contentType = detectMimeType(bytes);
    if (!contentType || (file.type && file.type.toLowerCase() !== contentType)) {
      return "Use JPEG, PNG, GIF, WebP, or PDF attachments.";
    }

    validated.push({
      file,
      bytes,
      contentType,
      extension: POST_ATTACHMENT_MIME_EXTENSIONS[contentType],
      name: safeAttachmentName(file.name, POST_ATTACHMENT_MIME_EXTENSIONS[contentType]),
    });
  }

  return validated;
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
    attachments = await validateAttachments(formData);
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
    const { data: post, error: postError } = await supabase
      .from("post")
      .insert({
        course_id: courseId,
        user_id: user.id,
        title,
        content,
        attachment: attachmentRecords.length > 0 ? attachmentRecords : null,
      })
      .select("id, course_id, user_id, title, content, attachment, created_at")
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
