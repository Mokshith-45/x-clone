// Deletes only the authenticated author's reply and returns its affected post.
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { isSameOriginMutation } from "@/lib/request-security";
import { fetchReplyCount } from "@/lib/replies/server";

const uuidSchema = z.string().uuid();

function privateJson(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}

/**
 * Verifies reply ownership, deletes under RLS, and confirms the outcome.
 */
export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  if (!isSameOriginMutation(request)) {
    return privateJson({ error: "Request origin is not allowed." }, 403);
  }
  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return privateJson({ error: "This reply address is invalid." }, 400);
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return privateJson({ error: "Authentication is required." }, 401);
  }

  const { data: reply, error: readError } = await supabase
    .from("replies")
    .select("id, post_id, user_id")
    .eq("id", id)
    .maybeSingle();
  if (readError) return privateJson({ error: "Unable to load this reply." }, 500);
  if (!reply) return privateJson({ error: "This reply could not be found." }, 404);
  if (reply.user_id !== user.id) {
    return privateJson({ error: "You can only delete your own replies." }, 403);
  }

  const { data: deleted, error: deleteError } = await supabase
    .from("replies")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();
  if (deleteError || !deleted) {
    const { data: remaining, error: verifyError } = await supabase
      .from("replies")
      .select("id")
      .eq("id", id)
      .maybeSingle();
    if (verifyError) {
      return privateJson({ error: "The deletion outcome could not be confirmed." }, 503);
    }
    if (remaining) {
      return privateJson({ error: "This reply could not be deleted." }, 500);
    }
  }

  try {
    const replyCount = await fetchReplyCount(supabase, reply.post_id);
    return privateJson({ deleted: true, postId: reply.post_id, replyCount, warning: null });
  } catch {
    console.error("Reply was deleted but the count could not be refreshed.");
    return privateJson({
      deleted: true,
      postId: reply.post_id,
      replyCount: null,
      warning: "The reply was deleted, but the reply count could not be refreshed.",
    });
  }
}
