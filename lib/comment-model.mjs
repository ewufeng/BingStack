export const DELETED_COMMENT_CONTENT = "This comment was deleted by the user.";

export function canManageComment(comment, currentUserId) {
  return Boolean(currentUserId && comment.user_id === currentUserId && !comment.deleted_at);
}

export function commentDeletionMode(hasChildren) {
  return hasChildren ? "preserve-thread" : "remove";
}

export function applyCommentEdit(comment, content, editedAt) {
  return { ...comment, content, edited_at: editedAt };
}

export function applyCommentDeletion(comment, deletedAt) {
  return { ...comment, content: DELETED_COMMENT_CONTENT, deleted_at: deletedAt };
}

export function replaceComment(comments, updated) {
  return comments.map((comment) => comment.id === updated.id ? updated : comment);
}

export function removeComment(comments, commentId) {
  return comments.filter((comment) => comment.id !== commentId);
}

export function buildCommentTree(comments) {
  const commentsById = new Map();
  const roots = [];

  for (const comment of comments) commentsById.set(comment.id, { ...comment, replies: [] });
  for (const comment of comments) {
    const node = commentsById.get(comment.id);
    if (!node) continue;
    const parent = comment.parent_comment_id ? commentsById.get(comment.parent_comment_id) : null;
    if (parent) parent.replies.push(node);
    else roots.push(node);
  }

  return roots;
}
