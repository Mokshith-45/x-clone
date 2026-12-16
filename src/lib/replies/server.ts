// Loads ordered reply pages and exact counts through the authenticated Supabase client.
import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";
import { encodeCursor } from "@/lib/pagination/server";
import {
  MAX_REPLY_PAGE_SIZE,
  REPLY_PAGE_SIZE,
  type ReplyCursor,
  type ReplyPage,
} from "@/lib/replies/contracts";
import { publicProfileColumns } from "@/lib/profile-schema";

/**
 * Returns an oldest-first reply page and batches author lookup for the page.
 */
export async function fetchReplyPage(
  supabase: SupabaseClient<Database>,
  viewerId: string,
  postId: string,
  cursor: ReplyCursor | null,
  requestedLimit: number,
): Promise<ReplyPage> {
  const limit = Math.min(
    MAX_REPLY_PAGE_SIZE,
    Math.max(1, Math.trunc(requestedLimit || REPLY_PAGE_SIZE)),
  );
  let query = supabase
    .from("replies")
    .select("id, post_id, user_id, content, created_at")
    .eq("post_id", postId)
    .order("created_at", { ascending: true })
    .order("id", { ascending: true })
    .limit(limit + 1);

  if (cursor) {
    query = query.or(
      `created_at.gt.${cursor.created_at},and(created_at.eq.${cursor.created_at},id.gt.${cursor.id})`,
    );
  }

  const { data: rows, error } = await query;
  if (error) throw error;

  const hasMore = rows.length > limit;
  const pageRows = rows.slice(0, limit);
  if (!pageRows.length) {
    return { replies: [], nextCursor: null, hasMore: false };
  }

  const authorIds = [...new Set(pageRows.map((reply) => reply.user_id))];
  const { data: authors, error: authorError } = await supabase
    .from("profiles")
    .select(publicProfileColumns)
    .in("id", authorIds);
  if (authorError) throw authorError;

  const authorById = new Map(authors.map((author) => [author.id, author]));
  const replies = pageRows.flatMap((reply) => {
    const author = authorById.get(reply.user_id);
    if (!author) return [];
    return [{
      id: reply.id,
      post_id: reply.post_id,
      user_id: reply.user_id,
      content: reply.content,
      created_at: reply.created_at,
      author: {
        id: author.id,
        username: author.username,
        display_name: author.display_name,
        avatar_url: author.avatar_url,
      },
      isOwner: reply.user_id === viewerId,
    }];
  });
  const last = pageRows[pageRows.length - 1];

  return {
    replies,
    hasMore,
    nextCursor:
      hasMore && last
        ? encodeCursor({ created_at: last.created_at, id: last.id })
        : null,
  };
}

/**
 * Returns an exact reply count without transferring reply rows.
 */
export async function fetchReplyCount(
  supabase: SupabaseClient<Database>,
  postId: string,
): Promise<number> {
  const { count, error } = await supabase
    .from("replies")
    .select("id", { count: "exact", head: true })
    .eq("post_id", postId);
  if (error) throw error;
  if (count === null) throw new Error("The database did not return a reply count.");
  return count;
}
