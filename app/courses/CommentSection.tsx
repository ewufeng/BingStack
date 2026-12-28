"use client";

import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import RelativeTime from "./RelativeTime";
import type { ThreadComment } from "../../lib/types";
import {
  applyCommentDeletion,
  applyCommentEdit,
  buildCommentTree,
  canManageComment,
  removeComment,
  replaceComment,
  type CommentWithReplies,
} from "../../lib/comment-model.mjs";

type CommentSectionProps = {
  courseId: number;
  postId: string;
  initialComments: ThreadComment[];
  canComment: boolean;
  currentUserId: string | null;
};

export default function CommentSection({ courseId, postId, initialComments, canComment, currentUserId }: CommentSectionProps) {
  const [comments, setComments] = useState(initialComments);
  const commentTree = useMemo(() => buildCommentTree(comments), [comments]);

  function addComment(comment: ThreadComment) {
    setComments((current) => [...current, comment]);
  }

  async function editComment(commentId: string, content: string) {
    const response = await fetch(`/api/courses/${courseId}/posts/${postId}/comments`, {
      method: "PATCH",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ commentId, content }),
    });
    const body = await response.json().catch(() => null);
    if (!response.ok || !body?.comment) {
      throw new Error(typeof body?.error === "string" ? body.error : "Unable to edit this comment. Try again.");
    }
    const updated = body.comment as ThreadComment;
    setComments((current) => {
      const existing = current.find((comment) => comment.id === commentId);
      return existing ? replaceComment(current, applyCommentEdit(existing, updated.content, updated.edited_at ?? new Date().toISOString())) : current;
    });
    return updated;
  }

  async function deleteComment(commentId: string) {
    const response = await fetch(`/api/courses/${courseId}/posts/${postId}/comments?commentId=${encodeURIComponent(commentId)}`, {
      method: "DELETE",
      credentials: "same-origin",
    });
    const body = await response.json().catch(() => null);
    if (!response.ok) {
      throw new Error(typeof body?.error === "string" ? body.error : "Unable to delete this comment. Try again.");
    }
    if (body?.removed === true) {
      setComments((current) => removeComment(current, commentId));
      return;
    }
    if (body?.comment) {
      const deleted = body.comment as ThreadComment;
      setComments((current) => replaceComment(current, applyCommentDeletion(deleted, deleted.deleted_at ?? new Date().toISOString())));
    }
  }

  return (
    <section className="mt-8 rounded-xl border border-(--color-line) bg-(--color-surface) p-5" aria-labelledby="thread-comments-heading">
      <h2 id="thread-comments-heading" className="m-0 text-base font-semibold">Comments <span className="font-normal text-(--color-muted)">({comments.length})</span></h2>
      {canComment ? (
        <CommentComposer courseId={courseId} postId={postId} onCommentAdded={addComment} />
      ) : (
        <p className="mb-0 mt-3 text-sm text-(--color-muted)"><Link href="/auth/login" className="font-semibold text-(--color-accent)">Log in</Link> to add a comment.</p>
      )}
      <div className="mt-5 divide-y divide-(--color-line)">
        {commentTree.length === 0 ? (
          <p className="m-0 border-t border-(--color-line) py-4 text-sm text-(--color-muted)">No comments yet. Start the conversation.</p>
        ) : commentTree.map((comment) => (
          <CommentItem
            key={comment.id}
            comment={comment}
            courseId={courseId}
            postId={postId}
            canComment={canComment}
            currentUserId={currentUserId}
            onCommentAdded={addComment}
            onEditComment={editComment}
            onDeleteComment={deleteComment}
          />
        ))}
      </div>
    </section>
  );
}

function CommentComposer({
  courseId,
  postId,
  parentCommentId = null,
  onCommentAdded,
}: {
  courseId: number;
  postId: string;
  parentCommentId?: string | null;
  onCommentAdded: (comment: ThreadComment) => void;
}) {
  const [content, setContent] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const textareaId = useId();

  function resizeTextarea() {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = "auto";
    textarea.style.height = `${textarea.scrollHeight}px`;
  }

  async function submitComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedContent = content.trim();
    if (!trimmedContent || pending) return;

    setPending(true);
    setError("");
    try {
      const response = await fetch(`/api/courses/${courseId}/posts/${postId}/comments`, {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: trimmedContent, parentCommentId }),
      });
      const body = await response.json().catch(() => null);
      if (!response.ok || !body?.comment) {
        throw new Error(typeof body?.error === "string" ? body.error : "Unable to post your comment. Try again.");
      }
      onCommentAdded(body.comment as ThreadComment);
      setContent("");
      if (textareaRef.current) textareaRef.current.style.height = "auto";
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Unable to post your comment. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="mt-4 grid gap-3" onSubmit={submitComment}>
      <label htmlFor={textareaId} className="sr-only">{parentCommentId ? "Write a reply" : "Add a comment"}</label>
      <textarea
        ref={textareaRef}
        id={textareaId}
        value={content}
        onChange={(event) => {
          setContent(event.target.value);
          resizeTextarea();
        }}
        maxLength={5000}
        rows={1}
        placeholder={parentCommentId ? "Write a reply…" : "Add to the conversation…"}
        className="min-h-11 w-full resize-none overflow-hidden rounded-lg border border-(--color-control-line) bg-(--color-canvas) px-3 py-2.5 text-sm leading-copy text-(--color-ink) outline-none focus:border-(--color-accent) focus:ring-2 focus:ring-(--color-accent-soft)"
      />
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending || !content.trim()} className="inline-flex min-h-10 items-center justify-center rounded-full bg-(--color-accent) px-5 text-sm font-semibold text-(--color-on-accent) hover:bg-(--color-accent-hover) disabled:cursor-not-allowed disabled:opacity-60">
          {pending ? "Posting…" : parentCommentId ? "Reply" : "Comment"}
        </button>
        {pending && <span className="text-sm text-(--color-muted)" role="status">Saving your {parentCommentId ? "reply" : "comment"}…</span>}
        {error && <p className="m-0 text-sm font-medium text-red-700" role="alert">{error}</p>}
      </div>
    </form>
  );
}

function CommentItem({
  comment,
  courseId,
  postId,
  canComment,
  currentUserId,
  onCommentAdded,
  onEditComment,
  onDeleteComment,
}: {
  comment: CommentWithReplies;
  courseId: number;
  postId: string;
  canComment: boolean;
  currentUserId: string | null;
  onCommentAdded: (comment: ThreadComment) => void;
  onEditComment: (commentId: string, content: string) => Promise<ThreadComment>;
  onDeleteComment: (commentId: string) => Promise<void>;
}) {
  const [replyOpen, setReplyOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editContent, setEditContent] = useState(comment.content);
  const [editPending, setEditPending] = useState(false);
  const [actionError, setActionError] = useState("");
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const canManage = canManageComment(comment, currentUserId);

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

  async function saveEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedContent = editContent.trim();
    if (!trimmedContent || editPending) return;
    setEditPending(true);
    setActionError("");
    try {
      await onEditComment(comment.id, trimmedContent);
      setEditing(false);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Unable to edit this comment. Try again.");
    } finally {
      setEditPending(false);
    }
  }

  async function deleteComment() {
    setMenuOpen(false);
    if (!window.confirm("Delete this comment?")) return;
    setActionError("");
    try {
      await onDeleteComment(comment.id);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Unable to delete this comment. Try again.");
    }
  }

  return (
    <article className="relative border-t border-(--color-line) py-4">
      {canManage && !editing && (
        <div ref={menuRef} className="absolute right-0 top-2">
          <button
            type="button"
            aria-label="Comment options"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            aria-controls={menuId}
            onClick={() => setMenuOpen((open) => !open)}
            className="flex size-8 items-center justify-center rounded-full text-xl leading-none text-(--color-muted) hover:bg-(--color-canvas) hover:text-(--color-ink)"
          >
            <span aria-hidden="true">⋮</span>
          </button>
          {menuOpen && (
            <div id={menuId} role="menu" aria-label="Comment actions" className="absolute right-0 top-full z-10 mt-1 min-w-32 overflow-hidden rounded-lg border border-(--color-line) bg-(--color-surface) p-1 shadow-lg">
              <button type="button" role="menuitem" onClick={() => { setMenuOpen(false); setEditContent(comment.content); setActionError(""); setEditing(true); }} className="block w-full rounded-md px-3 py-2 text-left text-sm text-(--color-body) hover:bg-(--color-canvas)">Edit</button>
              <button type="button" role="menuitem" onClick={deleteComment} className="block w-full rounded-md px-3 py-2 text-left text-sm text-red-700 hover:bg-(--color-canvas)">Delete</button>
            </div>
          )}
        </div>
      )}
      {!comment.deleted_at && <p className="m-0 pr-10 text-xs font-semibold text-(--color-body)">{comment.username} <span className="ml-1 font-normal text-(--color-muted)"><RelativeTime createdAt={comment.created_at} /></span>{comment.edited_at && <span className="ml-1 font-normal text-(--color-muted)">(edited)</span>}</p>}
      {editing ? (
        <form onSubmit={saveEdit} className="mt-2 grid gap-2">
          <label htmlFor={`edit-${comment.id}`} className="sr-only">Edit comment</label>
          <textarea id={`edit-${comment.id}`} autoFocus value={editContent} onChange={(event) => setEditContent(event.target.value)} maxLength={5000} rows={3} className="w-full resize-y rounded-lg border border-(--color-control-line) bg-(--color-canvas) px-3 py-2.5 text-sm leading-copy text-(--color-ink) outline-none focus:border-(--color-accent) focus:ring-2 focus:ring-(--color-accent-soft)" />
          <div className="flex flex-wrap items-center gap-2">
            <button type="submit" disabled={editPending || !editContent.trim()} className="inline-flex min-h-9 items-center justify-center rounded-full bg-(--color-accent) px-4 text-xs font-semibold text-(--color-on-accent) hover:bg-(--color-accent-hover) disabled:opacity-60">{editPending ? "Saving…" : "Save"}</button>
            <button type="button" disabled={editPending} onClick={() => { setEditing(false); setEditContent(comment.content); setActionError(""); }} className="inline-flex min-h-9 items-center justify-center rounded-full border border-(--color-line) px-4 text-xs font-semibold text-(--color-body) disabled:opacity-60">Cancel</button>
          </div>
        </form>
      ) : (
        <p className={`mb-0 ${comment.deleted_at ? "mt-0 italic text-(--color-muted)" : "mt-2 text-(--color-ink)"} whitespace-pre-wrap break-words text-sm leading-copy`}>
          {comment.content}
        </p>
      )}
      {actionError && <p className="mb-0 mt-2 text-sm font-medium text-red-700" role="alert">{actionError}</p>}
      {canComment && (
        <button type="button" onClick={() => setReplyOpen((open) => !open)} className="mt-2 rounded text-xs font-semibold text-(--color-accent) hover:underline">
          {replyOpen ? "Cancel reply" : "Reply"}
        </button>
      )}
      {replyOpen && canComment && (
        <div className="ml-3 border-l-2 border-(--color-line) pl-3 course-sm:ml-5 course-sm:pl-4">
          <CommentComposer
            courseId={courseId}
            postId={postId}
            parentCommentId={comment.id}
            onCommentAdded={(reply) => {
              onCommentAdded(reply);
              setReplyOpen(false);
            }}
          />
        </div>
      )}
      {comment.replies.length > 0 && (
        <div className="ml-3 mt-2 border-l-2 border-(--color-line) pl-3 course-sm:ml-5 course-sm:pl-4">
          {comment.replies.map((reply) => (
            <CommentItem
              key={reply.id}
              comment={reply}
              courseId={courseId}
              postId={postId}
              canComment={canComment}
              currentUserId={currentUserId}
              onCommentAdded={onCommentAdded}
              onEditComment={onEditComment}
              onDeleteComment={onDeleteComment}
            />
          ))}
        </div>
      )}
    </article>
  );
}
