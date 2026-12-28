import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "../../../../../lib/supabase/server";
import ThreadCard from "../../../ThreadCard";
import type { Course, CoursePost, CoursePostRouteContext, PostAttachment, ThreadPost } from "../../../../../lib/types";

export default function ThreadPage({ params }: CoursePostRouteContext) {
  return <Suspense fallback={<ThreadLoading />}><ThreadDetails params={params} /></Suspense>;
}

async function ThreadDetails({ params }: CoursePostRouteContext) {
  await connection();
  const { id, postId } = await params;
  if (!/^\d+$/.test(id) || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(postId)) notFound();

  const supabase = await createClient();
  const [{ data: course, error: courseError }, { data: post, error: postError }, { data: { user } }] = await Promise.all([
    supabase.from("course").select("id, code, name").eq("id", Number(id)).maybeSingle(),
    supabase.from("post").select("id, course_id, user_id, title, content, attachment, created_at, deleted_at, edited_at").eq("id", postId).eq("course_id", Number(id)).maybeSingle(),
    supabase.auth.getUser(),
  ]);

  if (courseError || postError) {
    console.error("Failed to load thread:", courseError?.message ?? postError?.message, courseError?.code ?? postError?.code);
    throw new Error("Unable to load this thread.");
  }
  if (!course || !post) notFound();

  const currentCourse = course as Course;
  const currentPost = post as CoursePost;
  const { data: profile } = currentPost.deleted_at
    ? { data: null }
    : await supabase.from("profiles").select("username").eq("id", currentPost.user_id).maybeSingle();
  const username = profile?.username ?? "Student";

  const thread: ThreadPost = {
    ...currentPost,
    username: currentPost.deleted_at ? "[deleted]" : username,
    attachments: currentPost.deleted_at ? [] : normalizeAttachments(currentPost.attachment),
    isOwner: Boolean(user && !user.is_anonymous && user.id === currentPost.user_id && !currentPost.deleted_at),
  };

  return (
    <main className="flex flex-1 flex-col bg-(--color-canvas) text-(--color-ink)">
      <section className="mx-auto w-full max-w-255 flex-1 px-5 py-10 course-sm:py-16">
        <Link href={`/courses/${currentCourse.id}`} className="inline-flex items-center gap-2 text-sm text-(--color-muted) no-underline hover:text-(--color-accent)">
          <span aria-hidden="true">←</span> Back to {currentCourse.code || currentCourse.name || "course threads"}
        </Link>
        <div className="mb-3 mt-8 text-eyebrow font-bold tracking-eyebrow text-(--color-muted) course-sm:mt-10">{currentCourse.code || "COURSE COMMUNITY"}</div>
        <ThreadCard post={thread} detail />
        <section className="mt-8 rounded-xl border border-dashed border-(--color-line) bg-(--color-surface) px-5 py-8" aria-label="Comments">
          <h2 className="m-0 text-base font-semibold">Comments</h2>
          <p className="mb-0 mt-2 text-sm text-(--color-muted)">Comments will be available soon.</p>
        </section>
      </section>
    </main>
  );
}

function normalizeAttachments(value: unknown): PostAttachment[] {
  if (!value) return [];
  const entries = Array.isArray(value) ? value : [value];
  return entries.flatMap((entry): PostAttachment[] => {
    if (typeof entry === "string") return [{ url: entry, name: entry.split(/[?#]/, 1)[0].split("/").pop() || "Attachment" }];
    if (!entry || typeof entry !== "object") return [];
    const item = entry as Record<string, unknown>;
    const attachment: PostAttachment = {};
    const url = item.url ?? item.publicUrl;
    const name = item.name ?? item.filename;
    const type = item.type ?? item.mime_type;
    if (typeof url === "string") attachment.url = url;
    if (typeof name === "string" && name.trim()) attachment.name = name.trim();
    if (typeof type === "string") attachment.type = type;
    if (typeof item.path === "string") attachment.path = item.path;
    if (typeof item.bucket === "string") attachment.bucket = item.bucket;
    if (!attachment.name) attachment.name = (attachment.url ?? attachment.path ?? "Attachment").split(/[?#]/, 1)[0].split("/").pop() || "Attachment";
    return [attachment];
  });
}

function ThreadLoading() {
  return <main className="flex flex-1 flex-col bg-(--color-canvas) text-(--color-ink)" aria-busy="true"><section className="mx-auto w-full max-w-255 flex-1 px-5 py-10 course-sm:py-16"><div className="h-5 w-36 animate-pulse rounded bg-(--color-surface-soft)" /><div className="mt-8 h-56 animate-pulse rounded-xl border border-(--color-line) bg-(--color-surface)" /></section></main>;
}
