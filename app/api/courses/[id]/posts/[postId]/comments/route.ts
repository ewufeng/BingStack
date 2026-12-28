import { NextResponse } from "next/server";
import type { CoursePostRouteContext, ThreadComment } from "../../../../../../../lib/types";
import { commentDeletionMode, DELETED_COMMENT_CONTENT } from "../../../../../../../lib/comment-model.mjs";
import { createClient } from "../../../../../../../lib/supabase/server";
import { createAdminClient } from "../../../../../../../lib/supabase/admin";

function fail(error: string, status: number) {
  return NextResponse.json({ error }, { status });
}

function cleanComment(value: string) {
  return value
    .normalize("NFC")
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "")
    .trim();
}

export async function POST(request: Request, context: CoursePostRouteContext) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user || user.is_anonymous) return fail("You must be logged in to comment.", 401);

    const { id, postId } = await context.params;
    if (!/^\d+$/.test(id) || !Number.isSafeInteger(Number(id)) || Number(id) <= 0 || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(postId)) {
      return fail("Thread not found.", 404);
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return fail("A comment is required.", 400);
    }
    const rawContent = body && typeof body === "object" ? (body as Record<string, unknown>).content : null;
    const rawParentCommentId = body && typeof body === "object" ? (body as Record<string, unknown>).parentCommentId : null;
    if (typeof rawContent !== "string") return fail("A comment is required.", 400);
    if (rawParentCommentId !== null && (typeof rawParentCommentId !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(rawParentCommentId))) {
      return fail("The parent comment is invalid.", 400);
    }
    const content = cleanComment(rawContent);
    if (!content) return fail("A comment cannot be empty.", 400);
    if (content.length > 5000) return fail("Comments must be 5,000 characters or fewer.", 400);

    const admin = createAdminClient();
    const { data: post, error: postError } = await admin.from("post")
      .select("id, deleted_at").eq("id", postId).eq("course_id", Number(id)).maybeSingle();
    if (postError) {
      console.error("Failed to look up thread for comment:", postError.code);
      return fail("Unable to post your comment right now.", 503);
    }
    if (!post) return fail("Thread not found.", 404);
    if (post.deleted_at) return fail("This thread has been deleted and cannot receive comments.", 409);

    if (rawParentCommentId) {
      const { data: parentComment, error: parentError } = await admin.from("comment")
        .select("id").eq("id", rawParentCommentId).eq("post_id", postId).maybeSingle();
      if (parentError) {
        console.error("Failed to look up parent comment:", parentError.code);
        return fail("Unable to post your reply right now.", 503);
      }
      if (!parentComment) return fail("The comment you are replying to was not found.", 404);
    }

    const { data: inserted, error: insertError } = await admin.from("comment")
      .insert({ post_id: postId, user_id: user.id, content, parent_comment_id: rawParentCommentId })
      .select("id, post_id, user_id, parent_comment_id, content, created_at, edited_at, deleted_at")
      .single();
    if (insertError || !inserted) {
      console.error("Failed to create comment:", insertError?.code);
      return fail("Unable to post your comment right now.", 503);
    }

    const { data: profile } = await admin.from("profiles").select("username").eq("id", user.id).maybeSingle();
    const comment: ThreadComment = { ...inserted, username: profile?.username ?? "Student" };
    return NextResponse.json({ comment }, { status: 201 });
  } catch (error) {
    console.error("Unexpected error while creating comment:", error);
    return fail("Unable to post your comment right now.", 503);
  }
}

export async function PATCH(request: Request, context: CoursePostRouteContext) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user || user.is_anonymous) return fail("You must be logged in to edit a comment.", 401);

    const { id, postId } = await context.params;
    if (!validThreadParams(id, postId)) return fail("Thread not found.", 404);
    const body = await request.json().catch(() => null);
    const rawContent = body && typeof body === "object" ? (body as Record<string, unknown>).content : null;
    const commentId = body && typeof body === "object" ? (body as Record<string, unknown>).commentId : null;
    if (typeof commentId !== "string" || !isUuid(commentId)) return fail("Comment not found.", 404);
    if (typeof rawContent !== "string") return fail("A comment is required.", 400);
    const content = cleanComment(rawContent);
    if (!content) return fail("A comment cannot be empty.", 400);
    if (content.length > 5000) return fail("Comments must be 5,000 characters or fewer.", 400);

    const admin = createAdminClient();
    const { data: existing, error: lookupError } = await admin.from("comment")
      .select("id, user_id, deleted_at").eq("id", commentId).eq("post_id", postId).maybeSingle();
    if (lookupError) {
      console.error("Failed to look up comment for editing:", lookupError.code);
      return fail("Unable to edit this comment right now.", 503);
    }
    if (!existing) return fail("Comment not found.", 404);
    if (existing.user_id !== user.id) return fail("You can only edit your own comments.", 403);
    if (existing.deleted_at) return fail("Deleted comments cannot be edited.", 409);

    const editedAt = new Date().toISOString();
    const { data: updated, error: updateError } = await admin.from("comment")
      .update({ content, edited_at: editedAt })
      .eq("id", existing.id).eq("post_id", postId).eq("user_id", user.id).is("deleted_at", null)
      .select("id, post_id, user_id, parent_comment_id, content, created_at, edited_at, deleted_at").maybeSingle();
    if (updateError) {
      console.error("Failed to edit comment:", updateError.code);
      return fail("Unable to edit this comment right now.", 503);
    }
    if (!updated) return fail("This comment can no longer be edited.", 409);
    const { data: profile } = await admin.from("profiles").select("username").eq("id", user.id).maybeSingle();
    const comment: ThreadComment = { ...updated, username: profile?.username ?? "Student" };
    return NextResponse.json({ comment });
  } catch (error) {
    console.error("Unexpected error while editing comment:", error);
    return fail("Unable to edit this comment right now.", 503);
  }
}

export async function DELETE(request: Request, context: CoursePostRouteContext) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user || user.is_anonymous) return fail("You must be logged in to delete a comment.", 401);

    const { id, postId } = await context.params;
    if (!validThreadParams(id, postId)) return fail("Thread not found.", 404);
    const url = new URL(request.url);
    const commentId = url.searchParams.get("commentId") ?? "";
    if (!isUuid(commentId)) return fail("Comment not found.", 404);

    const admin = createAdminClient();
    const { data: existing, error: lookupError } = await admin.from("comment")
      .select("id, user_id, content, created_at, parent_comment_id, edited_at, deleted_at")
      .eq("id", commentId).eq("post_id", postId).maybeSingle();
    if (lookupError) {
      console.error("Failed to look up comment for deletion:", lookupError.code);
      return fail("Unable to delete this comment right now.", 503);
    }
    if (!existing) return fail("Comment not found.", 404);
    if (existing.user_id !== user.id) return fail("You can only delete your own comments.", 403);
    if (existing.deleted_at) return fail("This comment has already been deleted.", 409);

    const { count: childCount, error: childCountError } = await admin.from("comment")
      .select("id", { count: "exact", head: true }).eq("post_id", postId).eq("parent_comment_id", commentId);
    if (childCountError || childCount === null) {
      console.error("Failed to check comment replies before deletion:", childCountError?.code);
      return fail("Unable to delete this comment right now.", 503);
    }

    if (commentDeletionMode(childCount > 0) === "remove") {
      const { data: removed, error: deleteError } = await admin.from("comment")
        .delete().eq("id", commentId).eq("post_id", postId).eq("user_id", user.id).is("deleted_at", null)
        .select("id").maybeSingle();
      if (deleteError) {
        console.error("Failed to remove comment:", deleteError.code);
        return fail("Unable to delete this comment right now.", 503);
      }
      if (!removed) return fail("This comment can no longer be deleted.", 409);
      return NextResponse.json({ comment: null, removed: true });
    }

    const deletedAt = new Date().toISOString();
    const { data: updated, error: updateError } = await admin.from("comment")
      .update({ content: DELETED_COMMENT_CONTENT, deleted_at: deletedAt })
      .eq("id", commentId).eq("post_id", postId).eq("user_id", user.id).is("deleted_at", null)
      .select("id, post_id, user_id, parent_comment_id, content, created_at, edited_at, deleted_at").maybeSingle();
    if (updateError) {
      console.error("Failed to preserve comment with replies:", updateError.code);
      return fail("Unable to delete this comment right now.", 503);
    }
    if (!updated) return fail("This comment can no longer be deleted.", 409);
    const comment: ThreadComment = { ...updated, username: "" };
    return NextResponse.json({ comment, removed: false });
  } catch (error) {
    console.error("Unexpected error while deleting comment:", error);
    return fail("Unable to delete this comment right now.", 503);
  }
}

function validThreadParams(id: string, postId: string) {
  return /^\d+$/.test(id) && Number.isSafeInteger(Number(id)) && Number(id) > 0 && isUuid(postId);
}

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

