// Serves authenticated reply pages and creates replies for existing posts.
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { isSameOriginMutation } from "@/lib/request-security";
import { publicProfileColumns } from "@/lib/profile-schema";
import { decodeCursor } from "@/lib/pagination/server";
import {
  MAX_REPLY_PAGE_SIZE,
  REPLY_PAGE_SIZE,
  replyContentSchema,
  type ReplyWithAuthor,
} from "@/lib/replies/contracts";
import { fetchReplyCount, fetchReplyPage } from "@/lib/replies/server";

const uuidSchema = z.string().uuid();
const replyInputSchema = z.object({ content: replyContentSchema }).strict();
const replyColumns = "id, post_id, user_id, content, created_at";

function privateJson(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}

/**
 * Authenticates the viewer and returns an oldest-first cursor page for one post.
 */
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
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

  const params = request.nextUrl.searchParams;
  const rawLimit = params.get("limit");
  const limit =
    rawLimit === null ? REPLY_PAGE_SIZE : Number(rawLimit);
  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_REPLY_PAGE_SIZE) {
    return privateJson({ error: "Reply page size must be between 1 and 20." }, 400);
  }

  let cursor;
  try {
    cursor = decodeCursor(params.get("cursor"));
  } catch {
    return privateJson({ error: "The reply cursor is invalid." }, 400);
  }

  try {
    const [page, replyCount] = await Promise.all([
      fetchReplyPage(supabase, user.id, id, cursor, limit),
      fetchReplyCount(supabase, id),
    ]);
    return privateJson({ ...page, replyCount });
  } catch {
    return privateJson({ error: "Unable to load replies. Please try again." }, 500);
  }
}

/**
 * Validates reply text, derives its author from the session, and inserts via RLS.
 */
export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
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

  const parsedInput = await request.json().catch(() => null);
  const input = replyInputSchema.safeParse(parsedInput);
  if (!input.success) {
    const message = input.error.issues[0]?.message ?? "The reply is invalid.";
    return privateJson({ error: message }, 400);
  }

  const { data: post, error: postError } = await supabase
    .from("posts")
    .select("id")
    .eq("id", id)
    .maybeSingle();
  if (postError) return privateJson({ error: "Unable to load this post." }, 500);
  if (!post) return privateJson({ error: "This post could not be found." }, 404);

  const { data: author, error: authorError } = await supabase
    .from("profiles")
    .select(publicProfileColumns)
    .eq("id", user.id)
    .maybeSingle();
  if (authorError) return privateJson({ error: "Unable to load your profile." }, 500);
  if (!author) return privateJson({ error: "Your profile could not be found." }, 404);

  const { data: created, error: insertError } = await supabase
    .from("replies")
    .insert({
      post_id: id,
      user_id: user.id,
      content: input.data.content,
    })
    .select(replyColumns)
    .single();
  if (insertError || !created) {
    console.error("Reply insertion failed.");
    return privateJson(
      { error: "Unable to publish your reply. Your draft is still available." },
      500,
    );
  }

  const reply: ReplyWithAuthor = {
    ...created,
    author: {
      id: author.id,
      username: author.username,
      display_name: author.display_name,
      avatar_url: author.avatar_url,
    },
    isOwner: true,
  };

  try {
    const replyCount = await fetchReplyCount(supabase, id);
    return privateJson({ reply, replyCount, warning: null }, 201);
  } catch {
    console.error("Reply was created but the count could not be refreshed.");
    return privateJson(
      {
        reply,
        replyCount: null,
        warning: "Your reply was posted, but the reply count could not be refreshed.",
      },
      201,
    );
  }
}
