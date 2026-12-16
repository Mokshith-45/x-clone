// Implements authenticated, cursor-paginated post queries without service credentials.
import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";
import {
  MAX_POST_PAGE_SIZE,
  POST_PAGE_SIZE,
  type PostCursor,
  type PostPage,
  type PostWithAuthor,
} from "@/lib/posts/contracts";
import { decodeCursor, encodeCursor } from "@/lib/pagination/server";
import { publicProfileColumns } from "@/lib/profile-schema";

const postColumns = "id, user_id, content, image_url, created_at";

/**
 * Fetches indexed exact counts in one server-side batch and only the viewer's likes.
 */
async function fetchPostEngagement(
  supabase: SupabaseClient<Database>,
  viewerId: string,
  postIds: string[],
): Promise<Map<string, { likeCount: number; replyCount: number; isLikedByViewer: boolean }>> {
  if (!postIds.length) return new Map();
  const { data: viewerLikes, error: viewerLikesError } = await supabase
    .from("likes")
    .select("post_id")
    .eq("user_id", viewerId)
    .in("post_id", postIds);
  if (viewerLikesError) throw viewerLikesError;

  const counts = await Promise.all(
    postIds.map(async (postId) => {
      const [likes, replies] = await Promise.all([
        supabase
          .from("likes")
          .select("id", { count: "exact", head: true })
          .eq("post_id", postId),
        supabase
          .from("replies")
          .select("id", { count: "exact", head: true })
          .eq("post_id", postId),
      ]);
      if (likes.error) throw likes.error;
      if (replies.error) throw replies.error;
      if (likes.count === null || replies.count === null) {
        throw new Error("The database did not return post engagement counts.");
      }
      return [
        postId,
        {
          likeCount: likes.count,
          replyCount: replies.count,
        },
      ] as const;
    }),
  );
  const countsByPostId = new Map(counts);
  const likedPostIds = new Set(viewerLikes.map((like) => like.post_id));
  return new Map(
    postIds.flatMap((postId) => {
      const count = countsByPostId.get(postId);
      return count
        ? [[postId, { ...count, isLikedByViewer: likedPostIds.has(postId) }] as const]
        : [];
    }),
  );
}

/**
 * Decodes a canonical base64url cursor and validates its timestamp and UUID.
 */
export function decodePostCursor(value: string | null): PostCursor | null {
  return decodeCursor(value);
}

/**
 * Encodes a stable database timestamp and UUID as the next-page cursor.
 */
export function encodePostCursor(cursor: PostCursor): string {
  return encodeCursor(cursor);
}

/**
 * Returns a newest-first page and its author profiles using one batched lookup.
 */
export async function fetchPostPage(
  supabase: SupabaseClient<Database>,
  viewerId: string,
  options: {
    authorId?: string;
    authorIds?: string[];
    postId?: string;
    cursor: PostCursor | null;
    limit: number;
  },
): Promise<PostPage> {
  const limit = Math.min(
    MAX_POST_PAGE_SIZE,
    Math.max(1, Math.trunc(options.limit || POST_PAGE_SIZE)),
  );
  if (options.authorIds && options.authorIds.length === 0) {
    return { posts: [], nextCursor: null, hasMore: false };
  }

  let query = supabase
    .from("posts")
    .select(postColumns)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(limit + 1);

  if (options.authorId) query = query.eq("user_id", options.authorId);
  if (options.authorIds) query = query.in("user_id", options.authorIds);
  if (options.postId) query = query.eq("id", options.postId);
  if (options.cursor) {
    const cursor = options.cursor;
    query = query.or(
      `created_at.lt.${cursor.created_at},and(created_at.eq.${cursor.created_at},id.lt.${cursor.id})`,
    );
  }

  const { data: rows, error } = await query;
  if (error) throw error;

  const hasMore = rows.length > limit;
  const pageRows = rows.slice(0, limit);
  if (pageRows.length === 0) {
    return { posts: [], nextCursor: null, hasMore: false };
  }

  const authorIds = [...new Set(pageRows.map((post) => post.user_id))];
  const { data: authors, error: authorError } = await supabase
    .from("profiles")
    .select(publicProfileColumns)
    .in("id", authorIds);
  if (authorError) throw authorError;

  const engagementByPostId = await fetchPostEngagement(
    supabase,
    viewerId,
    pageRows.map((post) => post.id),
  );
  const authorById = new Map(authors.map((author) => [author.id, author]));
  const posts: PostWithAuthor[] = pageRows.flatMap((post) => {
    const author = authorById.get(post.user_id);
    const engagement = engagementByPostId.get(post.id);
    if (!author || !engagement) return [];
    return [{
      id: post.id,
      user_id: post.user_id,
      content: post.content,
      image_url: post.image_url,
      created_at: post.created_at,
      engagement,
      author: {
        id: author.id,
        username: author.username,
        display_name: author.display_name,
        avatar_url: author.avatar_url,
      },
      isOwner: post.user_id === viewerId,
    }];
  });
  const last = pageRows[pageRows.length - 1];

  return {
    posts,
    hasMore,
    nextCursor:
      hasMore && last
        ? encodePostCursor({ created_at: last.created_at, id: last.id })
        : null,
  };
}

/**
 * Retrieves every account followed by the viewer without PostgREST truncation.
 */
export async function fetchFollowingIds(
  supabase: SupabaseClient<Database>,
  viewerId: string,
): Promise<string[]> {
  const followingIds: string[] = [];
  const chunkSize = 1000;

  for (let offset = 0; ; offset += chunkSize) {
    const { data, error } = await supabase
      .from("follows")
      .select("following_id")
      .eq("follower_id", viewerId)
      .order("following_id", { ascending: true })
      .range(offset, offset + chunkSize - 1);
    if (error) throw error;
    followingIds.push(...data.map((follow) => follow.following_id));
    if (data.length < chunkSize) return followingIds;
  }
}
