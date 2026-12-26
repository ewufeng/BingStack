import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import PostComposer, { SignInToPost } from "../../PostComposer";
import { createClient } from "../../../../lib/supabase/server";
import type { Course, CoursePageProps } from "../../../../lib/types";

export default function NewThreadPage({ params }: CoursePageProps) {
  return (
    <Suspense fallback={<NewThreadLoading />}>
      <NewThreadDetails params={params} />
    </Suspense>
  );
}

async function NewThreadDetails({ params }: CoursePageProps) {
  await connection();
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();

  const supabase = await createClient();
  const [{ data: course, error }, { data: { user } }] = await Promise.all([
    supabase.from("course").select("id, code, name").eq("id", Number(id)).maybeSingle(),
    supabase.auth.getUser(),
  ]);

  if (error) {
    console.error("Failed to fetch course:", error.message, error.code);
    throw new Error("Unable to load this course.");
  }
  if (!course) notFound();

  const currentCourse = course as Course;
  return (
    <main className="flex flex-1 flex-col bg-(--color-canvas) text-(--color-ink)">
      <section className="mx-auto w-full max-w-255 flex-1 px-5 py-10 course-sm:py-16">
        <Link href={`/courses/${currentCourse.id}`} className="inline-flex items-center gap-2 text-sm text-(--color-muted) no-underline hover:text-(--color-accent)">
          <span aria-hidden="true">←</span> Back to {currentCourse.code || currentCourse.name || "course threads"}
        </Link>
        <article className="mt-8 rounded-2xl border border-(--color-line) bg-(--color-surface) p-6 course-sm:mt-10 course-sm:p-10">
          <div className="text-eyebrow font-bold tracking-eyebrow text-(--color-muted)">BINGHAMTON UNIVERSITY · COURSE COMMUNITY</div>
          <h1 className="mb-3 mt-4 text-3xl font-semibold tracking-tight course-sm:text-5xl">Start a thread</h1>
          <p className="m-0 max-w-2xl text-sm leading-copy text-(--color-muted)">
            Share a question or start a conversation with your classmates in {currentCourse.name || currentCourse.code || "this course"}.
          </p>
        </article>
        <section className="mt-8 course-sm:mt-10" aria-label="New thread form">
          {user && !user.is_anonymous ? <PostComposer courseId={currentCourse.id} /> : <SignInToPost />}
        </section>
      </section>
    </main>
  );
}

function NewThreadLoading() {
  return (
    <main className="flex flex-1 flex-col bg-(--color-canvas) text-(--color-ink)" aria-busy="true">
      <section className="mx-auto w-full max-w-255 flex-1 px-5 py-10 course-sm:py-16">
        <div className="h-5 w-36 animate-pulse rounded bg-(--color-surface-soft)" />
        <div className="mt-8 h-48 animate-pulse rounded-2xl border border-(--color-line) bg-(--color-surface) course-sm:mt-10" />
      </section>
    </main>
  );
}
