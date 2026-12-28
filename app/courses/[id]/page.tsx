import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { createAdminClient } from "../../../lib/supabase/admin";
import { createClient } from "../../../lib/supabase/server";
import ThreadCard from "../ThreadCard";
import type { Course, CoursePageProps, CoursePost, CourseThreadData, PostAttachment } from "../../../lib/types";

async function getCourse(id: string): Promise<Course | null> {
  if (!/^\d+$/.test(id)) return null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("course")
    .select("id, code, name")
    .eq("id", Number(id))
    .maybeSingle();

  if (error) {
    console.error("Failed to fetch course:", error.message, error.code);
    throw new Error("Unable to load this course.");
  }

  return data;
}

async function getCourseThreads(courseId: number): Promise<CourseThreadData> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data, error } = await supabase
    .from("post")
    .select("id, course_id, user_id, title, content, attachment, created_at, deleted_at, edited_at")
    .eq("course_id", courseId)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    console.error("Failed to fetch course posts:", error.message, error.code);
    throw new Error("Unable to load course threads.");
  }

  const posts = (data ?? []) as CoursePost[];
  const authorIds = [...new Set(posts.map((post) => post.user_id))];
  const usernames = new Map<string, string>();

  if (authorIds.length > 0) {
    try {
      const admin = createAdminClient();
      const authors = await Promise.all(authorIds.map(async (userId) => {
        const { data: result, error: authorError } = await admin.auth.admin.getUserById(userId);
        if (authorError || !result.user) return [userId, "Student"] as const;
        const metadata = result.user.user_metadata;
        const username = metadata.username ?? metadata.display_name;
        return [userId, typeof username === "string" && username.trim() ? username.trim() : "Student"] as const;
      }));
      authors.forEach(([userId, username]) => usernames.set(userId, username));
    } catch {
      authorIds.forEach((userId) => usernames.set(userId, "Student"));
    }
  }

  return {
    posts: posts.map((post) => ({
      ...post,
      username: post.deleted_at ? "[deleted]" : usernames.get(post.user_id) ?? "Student",
      attachments: post.deleted_at ? [] : normalizeAttachments(post.attachment),
      isOwner: Boolean(user && !user.is_anonymous && user.id === post.user_id && !post.deleted_at),
    })),
  };
}

function normalizeAttachments(value: unknown): PostAttachment[] {
  if (!value) return [];
  const entries = Array.isArray(value) ? value : [value];
  return entries.flatMap((entry): PostAttachment[] => {
    if (typeof entry === "string") return [{ url: entry, name: attachmentName(entry) }];
    if (!entry || typeof entry !== "object") return [];

    const item = entry as Record<string, unknown>;
    const urlValue = item.url ?? item.publicUrl;
    const nameValue = item.name ?? item.filename;
    const typeValue = item.type ?? item.mime_type;
    const attachment: PostAttachment = {};
    if (typeof urlValue === "string") attachment.url = urlValue;
    if (typeof nameValue === "string" && nameValue.trim()) attachment.name = nameValue.trim();
    if (typeof typeValue === "string") attachment.type = typeValue;
    if (typeof item.path === "string") attachment.path = item.path;
    if (typeof item.bucket === "string") attachment.bucket = item.bucket;
    if (!attachment.name) attachment.name = attachmentName(attachment.url ?? attachment.path ?? "Attachment");
    return [attachment];
  });
}

function attachmentName(value: string) {
  const cleanValue = value.split(/[?#]/, 1)[0];
  const lastSegment = cleanValue.split("/").pop();
  try {
    return decodeURIComponent(lastSegment || "Attachment");
  } catch {
    return lastSegment || "Attachment";
  }
}

export default function CoursePage({ params }: CoursePageProps) {
  return (
    <Suspense fallback={<CourseLoading />}>
      <CourseDetails params={params} />
    </Suspense>
  );
}

async function CourseDetails({ params }: CoursePageProps) {
  await connection();
  const { id } = await params;
  const course = await getCourse(id);
  if (!course) notFound();
  const threadData = await getCourseThreads(course.id);

  return (
    <main className="flex flex-1 flex-col bg-(--color-canvas) text-(--color-ink)">
      <section className="mx-auto w-full max-w-255 flex-1 px-5 py-10 course-sm:py-16">
        <Link href="/courses" className="inline-flex items-center gap-2 text-sm text-(--color-muted) no-underline hover:text-(--color-accent)">
          <span aria-hidden="true">←</span> All courses
        </Link>

        <article className="mt-8 rounded-2xl border border-(--color-line) bg-(--color-surface) p-6 course-sm:mt-10 course-sm:p-10">
          <div className="text-eyebrow font-bold tracking-eyebrow text-(--color-muted)">BINGHAMTON UNIVERSITY · COURSE</div>
          {course.code && <p className="mb-2 mt-6 text-sm font-bold tracking-wide text-(--color-accent)">{course.code}</p>}
          <h1 className="mb-3 mt-2 text-3xl font-semibold tracking-tight course-sm:text-5xl">{course.name || course.code || "Untitled course"}</h1>
          <p className="m-0 max-w-2xl text-sm leading-copy text-(--color-muted)">
            Connect with classmates, exchange notes, and ask questions for this course.
          </p>
        </article>

        <section className="mt-10 course-sm:mt-14" aria-labelledby="course-threads-heading">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-4 border-b border-(--color-line) pb-3">
            <div>
              <div className="text-eyebrow font-bold tracking-eyebrow text-(--color-muted)">COURSE COMMUNITY</div>
              <h2 id="course-threads-heading" className="mb-0 mt-2 text-directory-heading tracking-directory-heading">Threads</h2>
            </div>
            <div className="flex items-center gap-3">
              {threadData.posts.length > 0 && (
                <span className="text-detail text-(--color-muted)">{threadData.posts.length}{threadData.posts.length === 50 ? "+" : ""} posts</span>
              )}
              <Link href={`/courses/${course.id}/new`} className="inline-flex min-h-10 items-center justify-center rounded-full bg-(--color-accent) px-5 text-sm font-semibold text-(--color-on-accent) no-underline hover:bg-(--color-accent-hover)">Start a thread</Link>
            </div>
          </div>

          {threadData.posts.length === 0 ? (
            <div className="rounded-xl border border-dashed border-(--color-line) px-6 py-12 text-center">
              <h3 className="mb-2 mt-0 text-base font-semibold">No threads yet</h3>
              <p className="m-0 text-sm text-(--color-muted)">Be the first to start a conversation for this course.</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {threadData.posts.map((post) => <ThreadCard key={post.id} post={post} />)}
            </div>
          )}
        </section>
      </section>
    </main>
  );
}

function CourseLoading() {
  return (
    <main className="flex flex-1 flex-col bg-(--color-canvas) text-(--color-ink)" aria-busy="true">
      <section className="mx-auto w-full max-w-255 flex-1 px-5 py-10 course-sm:py-16">
        <div className="h-5 w-28 animate-pulse rounded bg-(--color-surface-soft)" />
        <div className="mt-8 h-56 animate-pulse rounded-2xl border border-(--color-line) bg-(--color-surface) course-sm:mt-10" />
      </section>
    </main>
  );
}
