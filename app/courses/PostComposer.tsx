"use client";

import { type SubmitEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { PostComposerProps } from "../../lib/types";
import { POST_ATTACHMENT_ACCEPT, POST_CREATION_LIMITS } from "../../lib/post-attachments";

export default function PostComposer({ courseId }: PostComposerProps) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [fileNames, setFileNames] = useState<string[]>([]);

  async function createPost(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    const form = event.currentTarget;
    const formData = new FormData(form);
    setPending(true);
    setError("");
    setSuccess(false);

    try {
      const response = await fetch(`/api/courses/${courseId}/posts`, {
        method: "POST",
        credentials: "same-origin",
        body: formData,
      });
      const body = await response.json().catch(() => null);
      if (response.status !== 201) {
        throw new Error(typeof body?.error === "string" ? body.error : "Unable to create the post. Try again.");
      }

      form.reset();
      setFileNames([]);
      setSuccess(true);
      router.refresh();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Unable to create the post. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="mb-8 rounded-xl border border-(--color-line) bg-(--color-surface) p-4 course-sm:mb-10 course-sm:p-5" aria-labelledby="create-post-heading">
      <h2 id="create-post-heading" className="mb-4 mt-0 text-base font-semibold">Start a thread</h2>
      <form className="grid gap-3.5" onSubmit={createPost}>
        <label className="grid gap-1.5 text-xs font-semibold text-(--color-body)">
          Title
          <input
            className="min-h-11 rounded-lg border border-(--color-control-line) bg-(--color-canvas) px-3 text-sm font-normal text-(--color-ink) outline-none focus:border-(--color-accent) focus:ring-2 focus:ring-(--color-accent-soft)"
            name="title"
            required
            maxLength={POST_CREATION_LIMITS.titleCharacters}
            placeholder="What would you like to discuss?"
          />
        </label>
        <label className="grid gap-1.5 text-xs font-semibold text-(--color-body)">
          Description
          <textarea
            className="min-h-28 resize-y rounded-lg border border-(--color-control-line) bg-(--color-canvas) px-3 py-2.5 text-sm font-normal leading-copy text-(--color-ink) outline-none focus:border-(--color-accent) focus:ring-2 focus:ring-(--color-accent-soft)"
            name="content"
            required
            maxLength={POST_CREATION_LIMITS.contentCharacters}
            placeholder="Add context, a question, or details for your classmates…"
          />
        </label>
        <label className="grid gap-1.5 text-xs font-semibold text-(--color-body)">
          Attachments <span className="font-normal text-(--color-muted)">Optional · up to {POST_CREATION_LIMITS.attachmentCount} files, {POST_CREATION_LIMITS.attachmentBytes / (1024 * 1024)} MB each and {POST_CREATION_LIMITS.totalAttachmentBytes / (1024 * 1024)} MB total</span>
          <input
            className="block w-full min-w-0 text-xs text-(--color-muted) file:mr-3 file:rounded-md file:border file:border-(--color-line) file:bg-(--color-canvas) file:px-3 file:py-2 file:text-xs file:font-semibold file:text-(--color-body)"
            type="file"
            name="attachments"
            accept={POST_ATTACHMENT_ACCEPT}
            multiple
            onChange={(event) => setFileNames(Array.from(event.currentTarget.files ?? []).map((file) => file.name))}
          />
        </label>
        {fileNames.length > 0 && <p className="m-0 break-words text-detail text-(--color-muted)">{fileNames.join(" · ")}</p>}
        <div className="flex flex-wrap items-center gap-3">
          <button className="inline-flex min-h-10 items-center justify-center rounded-full bg-(--color-accent) px-5 text-sm font-semibold text-(--color-on-accent) hover:bg-(--color-accent-hover) disabled:cursor-wait disabled:opacity-60" type="submit" disabled={pending}>
            {pending ? "Posting…" : "Post thread"}
          </button>
          {success && <p className="m-0 text-sm text-(--color-accent)" role="status">Your thread was posted.</p>}
          {error && <p className="m-0 text-sm font-medium text-(--color-body)" role="alert">{error}</p>}
        </div>
      </form>
    </section>
  );
}

export function SignInToPost() {
  return (
    <div className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-(--color-line) bg-(--color-surface) p-4 course-sm:mb-10 course-sm:px-5">
      <p className="m-0 text-sm text-(--color-muted)">Sign in to start a thread for this course.</p>
      <Link href="/auth/login" className="inline-flex min-h-9 items-center rounded-full border border-(--color-line) px-4 text-xs font-semibold text-(--color-ink) no-underline hover:border-(--color-accent) hover:text-(--color-accent)">Log in</Link>
    </div>
  );
}
