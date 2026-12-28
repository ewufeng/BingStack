import type { ThreadComment } from "./types";

export const DELETED_COMMENT_CONTENT: string;
export type CommentWithReplies = ThreadComment & { replies: CommentWithReplies[] };
export type CommentDeletionMode = "remove" | "preserve-thread";

export function canManageComment(comment: ThreadComment, currentUserId: string | null): boolean;
export function commentDeletionMode(hasChildren: boolean): CommentDeletionMode;
export function applyCommentEdit(comment: ThreadComment, content: string, editedAt: string): ThreadComment;
export function applyCommentDeletion(comment: ThreadComment, deletedAt: string): ThreadComment;
export function replaceComment(comments: ThreadComment[], updated: ThreadComment): ThreadComment[];
export function removeComment(comments: ThreadComment[], commentId: string): ThreadComment[];
export function buildCommentTree(comments: ThreadComment[]): CommentWithReplies[];
