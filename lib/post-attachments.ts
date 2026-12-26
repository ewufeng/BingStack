export const POST_CREATION_LIMITS = {
  titleCharacters: 160,
  contentCharacters: 10_000,
  attachmentCount: 5,
  attachmentBytes: 5 * 1024 * 1024,
  totalAttachmentBytes: 15 * 1024 * 1024,
} as const;

export const POST_ATTACHMENT_MIME_EXTENSIONS = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/gif": "gif",
  "image/webp": "webp",
  "application/pdf": "pdf",
} as const;

export const POST_ATTACHMENT_ACCEPT = Object.keys(POST_ATTACHMENT_MIME_EXTENSIONS).join(",");
export const POST_ATTACHMENT_BUCKET = "bingstack-post-attachments";
