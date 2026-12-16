// Sets an authenticated viewer's like state without allowing duplicate rows.
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { isSameOriginMutation } from "@/lib/request-security";

const uuidSchema = z.string().uuid();

function privateJson(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}

/**
 * Verifies the session and target post before returning the authoritative count.
 */
async function setLikeState(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
  liked: boolean,
) {
  if (!isSameOriginMutation(request)) {
    return privateJson({ error: "Request origin is not allowed." }, 403);
  }
  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return privateJson({ error: "This post address is invalid." }, 400);
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return privateJson({ error: "Authentication is required." }, 401);
  }

  const { data: post, error: postError } = await supabase
    .from("posts")
    .select("id")
    .eq("id", id)
    .maybeSingle();
  if (postError) return privateJson({ error: "Unable to load this post." }, 500);
  if (!post) return privateJson({ error: "This post could not be found." }, 404);

  if (liked) {
    const { error: insertError } = await supabase
      .from("likes")
      .insert({ user_id: user.id, post_id: id });
    if (insertError) {
      if (insertError.code !== "23505") {
        console.error("Like insertion failed.");
        return privateJson({ error: "Unable to like this post." }, 500);
      }

      const { data: existing, error: existingError } = await supabase
        .from("likes")
        .select("id")
        .eq("user_id", user.id)
        .eq("post_id", id)
        .maybeSingle();
      if (existingError || !existing) {
        console.error("A duplicate-key like could not be verified.");
        return privateJson({ error: "Unable to confirm this like." }, 500);
      }
    }
  } else {
    const { error: deleteError } = await supabase
      .from("likes")
      .delete()
      .eq("user_id", user.id)
      .eq("post_id", id);
    if (deleteError) {
      console.error("Like removal failed.");
      return privateJson({ error: "Unable to unlike this post." }, 500);
    }
  }

  const [countResult, stateResult] = await Promise.all([
    supabase
      .from("likes")
      .select("id", { count: "exact", head: true })
      .eq("post_id", id),
    supabase
      .from("likes")
      .select("id")
      .eq("user_id", user.id)
      .eq("post_id", id)
      .maybeSingle(),
  ]);
  if (countResult.error || countResult.count === null || stateResult.error) {
    console.error("The like state changed but its current state or count could not be refreshed.");
    return privateJson({ error: "The like state changed but its count could not be refreshed." }, 503);
  }

  return privateJson({
    postId: id,
    isLiked: Boolean(stateResult.data),
    likeCount: countResult.count,
  });
}

/**
 * Establishes the desired liked state; a repeated request remains successful.
 */
export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  return setLikeState(request, context, true);
}

/**
 * Removes only the verified viewer's like and treats missing rows as already unliked.
 */
export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  return setLikeState(request, context, false);
}
