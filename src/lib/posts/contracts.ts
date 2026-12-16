// Defines validated post inputs and response types shared by client features.
import { z } from "zod";
import { cursorSchema } from "@/lib/pagination/contracts";

export const POST_PAGE_SIZE = 10;
export const MAX_POST_PAGE_SIZE = 20;

/**
 * Validates text using the same Unicode code-point limit as PostgreSQL char_length.
 */
export const postTextSchema = z
  .string()
  .refine((content) => Array.from(content).length <= 280, {
    message: "Posts must be 280 characters or fewer.",
  });

export const postCursorSchema = cursorSchema;

export type PostCursor = z.infer<typeof postCursorSchema>;

export type PostEngagement = {
  likeCount: number;
  replyCount: number;
  isLikedByViewer: boolean;
};

export type PostWithAuthor = {
  id: string;
  user_id: string;
  content: string;
  image_url: string | null;
  created_at: string;
  engagement: PostEngagement;
  author: {
    id: string;
    username: string;
    display_name: string;
    avatar_url: string | null;
  };
  isOwner: boolean;
};

export type PostPage = {
  posts: PostWithAuthor[];
  nextCursor: string | null;
  hasMore: boolean;
  followingCount?: number;
};
