// Defines validated flat-reply inputs, cursor pages, and public author data.
import { z } from "zod";
import { cursorSchema, type Cursor } from "@/lib/pagination/contracts";

export const REPLY_PAGE_SIZE = 10;
export const MAX_REPLY_PAGE_SIZE = 20;

export const replyCursorSchema = cursorSchema;

export const replyContentSchema = z
  .string()
  .refine((content) => content.trim().length > 0, {
    message: "Write a reply before posting.",
  })
  .refine((content) => Array.from(content).length <= 280, {
    message: "Replies must be 280 characters or fewer.",
  });

export type ReplyCursor = Cursor;

export type ReplyWithAuthor = {
  id: string;
  post_id: string;
  user_id: string;
  content: string;
  created_at: string;
  author: {
    id: string;
    username: string;
    display_name: string;
    avatar_url: string | null;
  };
  isOwner: boolean;
};

export type ReplyPage = {
  replies: ReplyWithAuthor[];
  nextCursor: string | null;
  hasMore: boolean;
};

export type ReplyPageResponse = ReplyPage & { replyCount: number };
