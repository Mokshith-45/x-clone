// Defines validated notification rows and the public data shown in the UI.
import { z } from "zod";
import type { NotificationType } from "@/types/database.types";
import { cursorSchema, type Cursor } from "@/lib/pagination/contracts";

export const NOTIFICATION_PAGE_SIZE = 20;
export const MAX_NOTIFICATION_PAGE_SIZE = 50;

export const notificationTypeSchema = z.enum(["follow", "like", "reply"]);
export const notificationCursorSchema = cursorSchema;

export const notificationRowSchema = z.object({
  id: z.string().uuid(),
  recipient_id: z.string().uuid(),
  actor_id: z.string().uuid(),
  type: notificationTypeSchema,
  post_id: z.string().uuid().nullable(),
  is_read: z.boolean(),
  created_at: z.string().datetime({ offset: true }),
});

export type NotificationCursor = Cursor;

export type SocialNotification = {
  id: string;
  recipientId: string;
  actorId: string;
  type: NotificationType;
  postId: string | null;
  isRead: boolean;
  createdAt: string;
  actor: {
    id: string;
    username: string;
    displayName: string;
    avatarUrl: string | null;
  };
  post: {
    id: string;
    content: string;
  } | null;
};

export type NotificationPage = {
  notifications: SocialNotification[];
  nextCursor: string | null;
  hasMore: boolean;
};
