export type AuthMode = "signup" | "login";

export type AuthFormProps = { mode: AuthMode };

export type AccountMenuProps = {
  username: string;
  onSignedOut: () => void;
};

export type SearchIconProps = {
  className?: string;
};

export type AuthSubmissionResponse = {
  emailVerificationRequired?: boolean;
};

export type AuthRouteContext = {
  params: Promise<{ action: string }>;
};

export type AuthUserRecord = {
  id: string;
  email?: string;
  created_at: string;
  user_metadata: Record<string, unknown>;
};

export type Course = {
  id: number;
  code: string | null;
  name: string | null;
};

export type PostAttachment = {
  name?: string;
  url?: string;
  type?: string;
  mime_type?: string;
  publicUrl?: string;
  path?: string;
  bucket?: string;
};

export type PostAttachmentMimeType =
  | "image/jpeg"
  | "image/png"
  | "image/gif"
  | "image/webp"
  | "application/pdf";

export type ValidatedPostAttachment = {
  file: File;
  bytes: Uint8Array;
  contentType: PostAttachmentMimeType;
  extension: string;
  name: string;
};

export type CoursePost = {
  id: string;
  course_id: number;
  user_id: string;
  title: string;
  content: string;
  attachment: PostAttachment[] | null;
  created_at: string;
  deleted_at: string | null;
  edited_at: string | null;
};

export type ThreadPost = CoursePost & {
  username: string;
  attachments: PostAttachment[];
  isOwner: boolean;
};

export type ThreadComment = {
  id: string;
  post_id: string;
  user_id: string;
  parent_comment_id: string | null;
  content: string;
  created_at: string;
  edited_at: string | null;
  deleted_at: string | null;
  username: string;
};

export type CreatedCommentResponse = { comment: ThreadComment };

export type CourseThreadData = {
  posts: ThreadPost[];
};

export type CoursePageProps = {
  params: Promise<{ id: string }>;
};

export type PostComposerProps = {
  courseId: number;
};

export type CoursePostsRouteContext = {
  params: Promise<{ id: string }>;
};

export type CoursePostRouteContext = {
  params: Promise<{ id: string; postId: string }>;
};

export type CreatedPostResponse = {
  post: CoursePost;
};

export type CourseCatalog =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; courses: Course[] };

export type CourseCatalogResponse = {
  courses?: unknown;
};
