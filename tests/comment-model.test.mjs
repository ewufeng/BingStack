import { describe, expect, it } from "vitest";
import {
  applyCommentDeletion,
  applyCommentEdit,
  buildCommentTree,
  canManageComment,
  commentDeletionMode,
  removeComment,
} from "../lib/comment-model.mjs";

const threadId = "11111111-1111-4111-8111-111111111111";

function comment(overrides = {}) {
  return {
    id: "22222222-2222-4222-8222-222222222222",
    post_id: threadId,
    user_id: "author-1",
    parent_comment_id: null,
    content: "Original comment",
    created_at: "2026-01-01T00:00:00.000Z",
    edited_at: null,
    deleted_at: null,
    username: "Author",
    ...overrides,
  };
}

describe("comment model integration", () => {
  it("editing a comment stores its new content and edited indicator timestamp", () => {
    const editedAt = "2026-01-02T00:00:00.000Z";
    const edited = applyCommentEdit(comment(), "Updated comment", editedAt);

    expect(edited.content).toBe("Updated comment");
    expect(edited.edited_at).toBe(editedAt);
    expect(edited.edited_at).toBeTruthy();
  });

  it("a comment with no children is removed", () => {
    const parent = comment();
    expect(commentDeletionMode(false)).toBe("remove");
    expect(removeComment([parent], parent.id)).toEqual([]);
  });

  it("a comment with children is kept as a deleted placeholder with replies intact", () => {
    const parent = comment();
    const child = comment({
      id: "33333333-3333-4333-8333-333333333333",
      parent_comment_id: parent.id,
      content: "A reply",
    });
    const deletedAt = "2026-01-02T00:00:00.000Z";
    const deletedParent = applyCommentDeletion(parent, deletedAt);
    const tree = buildCommentTree([deletedParent, child]);

    expect(commentDeletionMode(true)).toBe("preserve-thread");
    expect(tree[0].content).toBe("This comment was deleted by the user.");
    expect(tree[0].deleted_at).toBe(deletedAt);
    expect(tree[0].replies[0].id).toBe(child.id);
  });

  it("only the comment author can manage a non-deleted comment", () => {
    const ownComment = comment();
    expect(canManageComment(ownComment, "author-1")).toBe(true);
    expect(canManageComment(ownComment, "another-user")).toBe(false);
    expect(canManageComment(ownComment, null)).toBe(false);
    expect(canManageComment({ ...ownComment, deleted_at: "2026-01-02T00:00:00.000Z" }, "author-1")).toBe(false);
  });
});
