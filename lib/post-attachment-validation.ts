import type { PostAttachmentMimeType, ValidatedPostAttachment } from "./types";
import { POST_ATTACHMENT_MIME_EXTENSIONS, POST_CREATION_LIMITS } from "./post-attachments";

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

export async function validatePostAttachments(entries: FormDataEntryValue[]): Promise<ValidatedPostAttachment[] | string> {
  const files = entries.filter((entry): entry is File => entry instanceof File && entry.name.length > 0);
  if (entries.some((entry) => !(entry instanceof File))) return "Invalid attachment upload.";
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
