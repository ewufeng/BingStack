"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import RelativeTime from "./RelativeTime";
import { POST_ATTACHMENT_ACCEPT, POST_CREATION_LIMITS } from "../../lib/post-attachments";
import type { PostAttachment, ThreadPost } from "../../lib/types";

type ThreadCardProps = {
  post: ThreadPost;
  detail?: boolean;
};

export default function ThreadCard({ post, detail = false }: ThreadCardProps) {
  const router = useRouter();
  const menuRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [deleted, setDeleted] = useState(Boolean(post.deleted_at));
  const [menuOpen, setMenuOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(post.title);
  const [content, setContent] = useState(post.content);
  const [attachments, setAttachments] = useState(post.attachments);
  const [removedAttachmentIndexes, setRemovedAttachmentIndexes] = useState<number[]>([]);
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const [editedAt, setEditedAt] = useState(post.edited_at);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!menuOpen) return;

    function handlePointerDown(event: PointerEvent) {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  async function deleteThread() {
    setMenuOpen(false);
    if (!window.confirm("Delete this thread? Threads with comments will stay visible with their content removed.")) return;

    setPending(true);
    setError("");
    try {
      const response = await fetch(`/api/courses/${post.course_id}/posts/${post.id}`, { method: "DELETE" });
      const body = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(typeof body?.error === "string" ? body.error : "Unable to delete the thread. Try again.");
      }
      if (body?.deleted === true) {
        router.replace(`/courses/${post.course_id}`);
        router.refresh();
        return;
      }
      setDeleted(true);
      setEditing(false);
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Unable to delete the thread. Try again.");
    } finally {
      setPending(false);
    }
  }

  async function saveThread(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      const formData = new FormData();
      formData.set("title", title);
      formData.set("content", content);
      formData.set("removeAttachmentIndexes", JSON.stringify(removedAttachmentIndexes));
      newFiles.forEach((file) => formData.append("attachments", file));
      const response = await fetch(`/api/courses/${post.course_id}/posts/${post.id}`, {
        method: "PATCH",
        body: formData,
      });
      const body = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(typeof body?.error === "string" ? body.error : "Unable to edit the thread. Try again.");
      }
      if (typeof body?.post?.title === "string") setTitle(body.post.title);
      if (typeof body?.post?.content === "string") setContent(body.post.content);
      setAttachments(normalizeAttachments(body?.post?.attachment));
      setEditedAt(typeof body?.post?.edited_at === "string" ? body.post.edited_at : null);
      setNewFiles([]);
      if (fileInputRef.current) fileInputRef.current.value = "";
      setRemovedAttachmentIndexes([]);
      setEditing(false);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to edit the thread. Try again.");
    } finally {
      setPending(false);
    }
  }

  function startEditing() {
    setMenuOpen(false);
    setError("");
    setEditing(true);
  }

  function cancelEditing() {
    setTitle(post.title);
    setContent(post.content);
    setAttachments(post.attachments);
    setNewFiles([]);
    if (fileInputRef.current) fileInputRef.current.value = "";
    setRemovedAttachmentIndexes([]);
    setError("");
    setEditing(false);
  }

  return (
    <article
      className={`relative min-w-0 rounded-xl border border-(--color-line) bg-(--color-surface) p-4 transition-colors hover:border-(--color-control-line) course-sm:p-5 ${detail ? "" : "cursor-pointer"}`}
      role={detail ? undefined : "link"}
      tabIndex={detail ? undefined : 0}
      aria-label={detail ? undefined : `Open thread: ${post.title}`}
      onClick={(event) => {
        if (detail || (event.target as HTMLElement).closest("a, button, input, textarea, select, form")) return;
        router.push(`/courses/${post.course_id}/threads/${post.id}`);
      }}
      onKeyDown={(event) => {
        if (!detail && (event.key === "Enter" || event.key === " ")) {
          event.preventDefault();
          router.push(`/courses/${post.course_id}/threads/${post.id}`);
        }
      }}
    >
      {detail && post.isOwner && !deleted && <div ref={menuRef} className="absolute right-3 top-3 z-10 course-sm:right-4 course-sm:top-4">
        <button
          type="button"
          aria-label="Thread options"
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
          disabled={pending || editing}
          className="flex size-9 items-center justify-center rounded-full text-xl leading-none text-(--color-muted) hover:bg-(--color-canvas) hover:text-(--color-ink) disabled:opacity-50"
        >
          <span aria-hidden="true">⋮</span>
        </button>
        {menuOpen && <div role="menu" aria-label="Thread actions" className="absolute right-0 top-full mt-1 min-w-36 overflow-hidden rounded-lg border border-(--color-line) bg-(--color-surface) p-1 shadow-lg">
          <button type="button" role="menuitem" onClick={startEditing} className="block w-full rounded-md px-3 py-2 text-left text-sm text-(--color-body) hover:bg-(--color-canvas)">Edit thread</button>
          <button type="button" role="menuitem" onClick={deleteThread} className="block w-full rounded-md px-3 py-2 text-left text-sm text-red-700 hover:bg-(--color-canvas)">Delete thread</button>
        </div>}
      </div>}

      {editing ? (
        <form onSubmit={saveThread} className="space-y-3">
          <label className="block text-sm font-semibold text-(--color-body)">
            Title
            <input
              autoFocus
              required
              maxLength={POST_CREATION_LIMITS.titleCharacters}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              className="mt-1.5 min-h-11 w-full rounded-lg border border-(--color-control-line) bg-(--color-canvas) px-3 text-sm text-(--color-ink) outline-none focus:border-(--color-accent)"
            />
          </label>
          <label className="block text-sm font-semibold text-(--color-body)">
            Thread
            <textarea
              required
              maxLength={POST_CREATION_LIMITS.contentCharacters}
              rows={5}
              value={content}
              onChange={(event) => setContent(event.target.value)}
              className="mt-1.5 w-full resize-y rounded-lg border border-(--color-control-line) bg-(--color-canvas) px-3 py-2 text-sm leading-copy text-(--color-ink) outline-none focus:border-(--color-accent)"
            />
          </label>
          <div className="space-y-2 text-sm text-(--color-body)">
            <p className="m-0 font-semibold">Attachments</p>
            {attachments.map((attachment, index) => removedAttachmentIndexes.includes(index) ? null : (
              <div key={`${attachment.path ?? attachment.url ?? attachment.name}-${index}`} className="flex min-w-0 items-center justify-between gap-3 rounded-lg border border-(--color-line) px-3 py-2">
                <span className="min-w-0 truncate">{attachment.name || "Attachment"}</span>
                <button
                  type="button"
                  onClick={() => setRemovedAttachmentIndexes((removed) => [...removed, index])}
                  className="shrink-0 text-xs font-semibold text-red-700 hover:underline"
                  aria-label={`Remove ${attachment.name || "attachment"}`}
                >
                  Remove
                </button>
              </div>
            ))}
            <label className="grid gap-1.5 text-xs font-semibold text-(--color-muted)">
              Add attachments <span className="font-normal">Up to {POST_CREATION_LIMITS.attachmentCount} total</span>
              <input
                ref={fileInputRef}
                type="file"
                accept={POST_ATTACHMENT_ACCEPT}
                multiple
                onChange={(event) => setNewFiles(Array.from(event.currentTarget.files ?? []))}
                className="block w-full min-w-0 text-xs file:mr-3 file:rounded-md file:border file:border-(--color-line) file:bg-(--color-canvas) file:px-3 file:py-2 file:text-xs file:font-semibold file:text-(--color-body)"
              />
            </label>
            {newFiles.length > 0 && <p className="m-0 break-words text-xs text-(--color-muted)">{newFiles.map((file) => file.name).join(" · ")}</p>}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="submit" disabled={pending} className="min-h-9 rounded-full bg-(--color-accent) px-4 text-sm font-semibold text-(--color-on-accent) hover:bg-(--color-accent-hover) disabled:cursor-wait disabled:opacity-60">
              {pending ? "Saving…" : "Save changes"}
            </button>
            <button type="button" onClick={cancelEditing} disabled={pending} className="min-h-9 rounded-full border border-(--color-line) px-4 text-sm font-semibold text-(--color-body) hover:bg-(--color-canvas) disabled:opacity-60">Cancel</button>
          </div>
        </form>
      ) : (
        <>
          <h3 className={`m-0 break-words pr-10 text-base font-semibold leading-snug tracking-tight [overflow-wrap:anywhere] course-sm:text-lg ${deleted ? "text-(--color-muted)" : "text-(--color-ink)"}`}>
            {deleted ? "[deleted]" : title}
          </h3>
          <div className="mt-2 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-detail text-(--color-muted)">
            <span className="max-w-full truncate font-semibold text-(--color-body)">{deleted ? "[deleted]" : post.username}</span>
            <span aria-hidden="true">·</span>
            <RelativeTime createdAt={post.created_at} />
            {!deleted && editedAt && <span className="italic">(edited)</span>}
          </div>
          {deleted ? (
            <p className="mt-3 mb-0 text-sm italic leading-copy text-(--color-muted)">[deleted]</p>
          ) : content.trim() ? (
            <p className={`mt-3 mb-0 break-words text-sm leading-copy text-(--color-body) [overflow-wrap:anywhere] ${detail ? "whitespace-pre-wrap" : "line-clamp-3"}`}>{content}</p>
          ) : null}
          {!deleted && attachments.length > 0 && <div className="mt-3 flex flex-wrap gap-2">
            {attachments.map((attachment, index) => isImageAttachment(attachment) && attachment.url ? (
              <a key={`${post.id}-attachment-${index}`} href={attachment.url} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-lg border border-(--color-line)" aria-label={`Open image attachment: ${attachment.name}`}>
                <Image src={attachment.url} alt={attachment.name ?? "Post attachment"} width={320} height={192} unoptimized className="max-h-48 max-w-full object-cover course-sm:max-w-72" />
              </a>
            ) : (
              <a key={`${post.id}-attachment-${index}`} href={attachment.url} target={attachment.url ? "_blank" : undefined} rel={attachment.url ? "noreferrer" : undefined} className="inline-flex max-w-full items-center gap-2 rounded-lg border border-(--color-line) bg-(--color-canvas) px-3 py-2 text-xs font-medium text-(--color-body) no-underline hover:border-(--color-control-line)">
                <span aria-hidden="true">↗</span><span className="max-w-64 truncate">{attachment.name || "Attachment"}</span>
              </a>
            ))}
          </div>}
        </>
      )}
      {error && <p className="mt-3 mb-0 text-sm text-red-700" role="alert">{error}</p>}
    </article>
  );
}

function normalizeAttachments(value: unknown): PostAttachment[] {
  if (!value) return [];
  const entries = Array.isArray(value) ? value : [value];
  return entries.flatMap((entry): PostAttachment[] => {
    if (typeof entry === "string") return [{ url: entry, name: entry.split("/").pop() || "Attachment" }];
    if (!entry || typeof entry !== "object") return [];
    const item = entry as Record<string, unknown>;
    const attachment: PostAttachment = {};
    const name = item.name ?? item.filename;
    const url = item.url ?? item.publicUrl;
    const type = item.type ?? item.mime_type;
    if (typeof name === "string") attachment.name = name;
    if (typeof url === "string") attachment.url = url;
    if (typeof type === "string") attachment.type = type;
    if (typeof item.path === "string") attachment.path = item.path;
    if (typeof item.bucket === "string") attachment.bucket = item.bucket;
    return [attachment];
  });
}

function isImageAttachment(attachment: ThreadPost["attachments"][number]) {
  const type = attachment.type?.toLowerCase();
  const value = `${attachment.name ?? ""} ${attachment.url ?? ""}`.toLowerCase();
  return type?.startsWith("image/") || /\.(avif|gif|jpe?g|png|webp)(?:[?#\s]|$)/i.test(value);
}
