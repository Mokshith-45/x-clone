// Serves the authenticated user's chronological posts from followed accounts.
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { fetchFollowingIds, fetchPostPage, decodePostCursor } from "@/lib/posts/server";
import { MAX_POST_PAGE_SIZE, POST_PAGE_SIZE } from "@/lib/posts/contracts";

const limitSchema = z.coerce.number().int().min(1).max(MAX_POST_PAGE_SIZE);

function privateJson(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}

/**
 * Resolves followed UUIDs for the verified viewer and returns one stable feed page.
 */
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return privateJson({ error: "Authentication is required." }, 401);
  }

  const params = request.nextUrl.searchParams;
  const rawLimit = params.get("limit");
  const parsedLimit = rawLimit === null
    ? { success: true as const, data: POST_PAGE_SIZE }
    : limitSchema.safeParse(rawLimit);
  if (!parsedLimit.success) {
    return privateJson({ error: "Post page size must be between 1 and 20." }, 400);
  }

  let cursor;
  try {
    cursor = decodePostCursor(params.get("cursor"));
  } catch {
    return privateJson({ error: "The post cursor is invalid." }, 400);
  }

  try {
    const followingIds = await fetchFollowingIds(supabase, user.id);
    if (!followingIds.length) {
      return privateJson({
        posts: [],
        nextCursor: null,
        hasMore: false,
        followingCount: 0,
      });
    }

    const page = await fetchPostPage(supabase, user.id, {
      authorIds: followingIds,
      cursor,
      limit: parsedLimit.data,
    });
    return privateJson({ ...page, followingCount: followingIds.length });
  } catch {
    return privateJson({ error: "Unable to load your timeline. Please try again." }, 500);
  }
}
