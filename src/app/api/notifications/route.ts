// Returns private, cursor-paginated notifications with batched actor and post data.
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { decodeCursor, encodeCursor } from "@/lib/pagination/server";
import {
  MAX_NOTIFICATION_PAGE_SIZE,
  NOTIFICATION_PAGE_SIZE,
} from "@/lib/notifications/contracts";

const limitSchema = z.coerce.number().int().min(1).max(MAX_NOTIFICATION_PAGE_SIZE);

function privateJson(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}

/**
 * Authenticates the recipient and returns one newest-first notification page.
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
  const parsedLimit =
    rawLimit === null
      ? { success: true as const, data: NOTIFICATION_PAGE_SIZE }
      : limitSchema.safeParse(rawLimit);
  if (!parsedLimit.success) {
    return privateJson({ error: "Notification page size must be between 1 and 50." }, 400);
  }

  let cursor;
  try {
    cursor = decodeCursor(params.get("cursor"));
  } catch {
    return privateJson({ error: "The notification cursor is invalid." }, 400);
  }

  let query = supabase
    .from("notifications")
    .select("id, recipient_id, actor_id, type, post_id, is_read, created_at")
    .eq("recipient_id", user.id)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(parsedLimit.data + 1);
  if (cursor) {
    query = query.or(
      `created_at.lt.${cursor.created_at},and(created_at.eq.${cursor.created_at},id.lt.${cursor.id})`,
    );
  }

  const { data: rows, error } = await query;
  if (error) {
    console.error("Notification page query failed.", {
      code: error.code,
      message: error.message,
    });
    return privateJson({ error: "Unable to load notifications." }, 500);
  }

  const hasMore = rows.length > parsedLimit.data;
  const pageRows = rows.slice(0, parsedLimit.data);
  const actorIds = [...new Set(pageRows.map((row) => row.actor_id))];
  const postIds = [
    ...new Set(
      pageRows.flatMap((row) => (row.post_id ? [row.post_id] : [])),
    ),
  ];

  const [actorResult, postResult] = await Promise.all([
    actorIds.length
      ? supabase
          .from("profiles")
          .select("id, username, display_name, avatar_url")
          .in("id", actorIds)
      : Promise.resolve({ data: [], error: null }),
    postIds.length
      ? supabase.from("posts").select("id, content").in("id", postIds)
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (actorResult.error || postResult.error) {
    console.error("Notification related data query failed.");
    return privateJson({ error: "Unable to load notification details." }, 500);
  }

  const actorsById = new Map(actorResult.data.map((actor) => [actor.id, actor]));
  const postsById = new Map(postResult.data.map((post) => [post.id, post]));
  if (pageRows.some((row) => !actorsById.has(row.actor_id))) {
    console.error("A notification actor profile could not be resolved.");
    return privateJson({ error: "Notification details are unavailable." }, 500);
  }

  const notifications = pageRows.flatMap((row) => {
    const actor = actorsById.get(row.actor_id);
    if (!actor) return [];
    const post = row.post_id ? postsById.get(row.post_id) : undefined;
    return [{
      id: row.id,
      recipientId: row.recipient_id,
      actorId: row.actor_id,
      type: row.type,
      postId: row.post_id,
      isRead: row.is_read,
      createdAt: row.created_at,
      actor: {
        id: actor.id,
        username: actor.username,
        displayName: actor.display_name,
        avatarUrl: actor.avatar_url,
      },
      post: post ? { id: post.id, content: post.content } : null,
    }];
  });
  const last = pageRows[pageRows.length - 1];

  return privateJson({
    notifications,
    hasMore,
    nextCursor:
      hasMore && last
        ? encodeCursor({ created_at: last.created_at, id: last.id })
        : null,
  });
}
