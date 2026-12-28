import assert from "node:assert/strict";
import test from "node:test";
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

test("editing a comment stores its new content and edited indicator timestamp", () => {
  const editedAt = "2026-01-02T00:00:00.000Z";
  const edited = applyCommentEdit(comment(), "Updated comment", editedAt);

  assert.equal(edited.content, "Updated comment");
  assert.equal(edited.edited_at, editedAt);
  assert.ok(edited.edited_at, "the UI uses edited_at to show the edited indicator");
});

test("a comment with no children is removed", () => {
  const parent = comment();
  assert.equal(commentDeletionMode(false), "remove");
  assert.deepEqual(removeComment([parent], parent.id), []);
});

test("a comment with children is kept as a deleted placeholder with replies intact", () => {
  const parent = comment();
  const child = comment({
    id: "33333333-3333-4333-8333-333333333333",
    parent_comment_id: parent.id,
    content: "A reply",
  });
  const deletedAt = "2026-01-02T00:00:00.000Z";
  const deletedParent = applyCommentDeletion(parent, deletedAt);
  const tree = buildCommentTree([deletedParent, child]);

  assert.equal(commentDeletionMode(true), "preserve-thread");
  assert.equal(tree[0].content, "This comment was deleted by the user.");
  assert.equal(tree[0].deleted_at, deletedAt);
  assert.equal(tree[0].replies[0].id, child.id);
});

test("only the comment author can manage a non-deleted comment", () => {
  const ownComment = comment();
  assert.equal(canManageComment(ownComment, "author-1"), true);
  assert.equal(canManageComment(ownComment, "another-user"), false);
  assert.equal(canManageComment(ownComment, null), false);
  assert.equal(canManageComment({ ...ownComment, deleted_at: "2026-01-02T00:00:00.000Z" }, "author-1"), false);
});
