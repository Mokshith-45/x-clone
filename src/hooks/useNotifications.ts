"use client";

// Loads private notification pages/counts and coordinates read-state mutations.
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
} from "@tanstack/react-query";
import { z } from "zod";
import { useAuth } from "@/contexts/auth-context";
import { useToast } from "@/contexts/toast-context";
import { parseApiResponse } from "@/lib/api-response";
import {
  NOTIFICATION_PAGE_SIZE,
  notificationTypeSchema,
  type NotificationPage,
} from "@/lib/notifications/contracts";

const notificationSchema = z.object({
  id: z.string().uuid(),
  recipientId: z.string().uuid(),
  actorId: z.string().uuid(),
  type: notificationTypeSchema,
  postId: z.string().uuid().nullable(),
  isRead: z.boolean(),
  createdAt: z.string().datetime({ offset: true }),
  actor: z.object({
    id: z.string().uuid(),
    username: z.string(),
    displayName: z.string(),
    avatarUrl: z.string().nullable(),
  }),
  post: z.object({ id: z.string().uuid(), content: z.string() }).nullable(),
});

const notificationPageSchema = z.object({
  notifications: z.array(notificationSchema),
  nextCursor: z.string().nullable(),
  hasMore: z.boolean(),
});

const unreadCountSchema = z.object({ count: z.number().int().nonnegative() });
const markReadSchema = z.object({
  id: z.string().uuid(),
  isRead: z.boolean(),
  changed: z.boolean(),
});
const markAllReadSchema = z.object({
  changedIds: z.array(z.string().uuid()),
});

export const notificationKeys = {
  list: (viewerId: string) => ["notifications", viewerId, "list"] as const,
  unreadCount: (viewerId: string) =>
    ["notifications", "unread-count", viewerId] as const,
};

/** Updates one notification consistently across every cached page for its viewer. */
function updateCachedNotification(
  queryClient: ReturnType<typeof useQueryClient>,
  viewerId: string,
  notificationId: string,
  isRead: boolean,
) {
  queryClient.setQueriesData<InfiniteData<NotificationPage, string | null>>(
    { queryKey: notificationKeys.list(viewerId) },
    (cached) =>
      cached
        ? {
            ...cached,
            pages: cached.pages.map((page) => ({
              ...page,
              notifications: page.notifications.map((notification) =>
                notification.id === notificationId
                  ? { ...notification, isRead }
                  : notification,
              ),
            })),
          }
        : cached,
  );
}

/**
 * Loads private notification pages newest-first and supports cursor pagination.
 */
export function useNotifications() {
  const { user, status } = useAuth();
  return useInfiniteQuery({
    queryKey: user
      ? notificationKeys.list(user.id)
      : ["notifications", "signed-out", "list"],
    enabled: status === "authenticated" && Boolean(user),
    initialPageParam: null as string | null,
    staleTime: 15_000,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    queryFn: async ({ pageParam }): Promise<NotificationPage> => {
      const params = new URLSearchParams({
        limit: String(NOTIFICATION_PAGE_SIZE),
      });
      if (pageParam) params.set("cursor", pageParam);
      const body = await parseApiResponse(
        await fetch(`/api/notifications?${params.toString()}`, {
          cache: "no-store",
        }),
      );
      const parsed = notificationPageSchema.safeParse(body);
      if (!parsed.success) {
        throw new Error("The server returned an invalid notification page.");
      }
      return parsed.data;
    },
    getNextPageParam: (lastPage) =>
      lastPage.hasMore ? lastPage.nextCursor ?? undefined : undefined,
  });
}

/**
 * Reads the exact unread total, including notifications outside loaded pages.
 */
export function useUnreadNotificationCount() {
  const { user, status } = useAuth();
  return useQuery({
    queryKey: user
      ? notificationKeys.unreadCount(user.id)
      : ["notifications", "unread-count", "signed-out"],
    enabled: status === "authenticated" && Boolean(user),
    staleTime: 15_000,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    queryFn: async () => {
      const body = await parseApiResponse(
        await fetch("/api/notifications/unread-count", { cache: "no-store" }),
      );
      const parsed = unreadCountSchema.safeParse(body);
      if (!parsed.success) {
        throw new Error("The server returned an invalid unread count.");
      }
      return parsed.data.count;
    },
  });
}

/**
 * Marks one notification read optimistically and rolls back only that row.
 */
export function useMarkNotificationRead() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { notify } = useToast();

  return useMutation({
    mutationKey: ["notification-read", user?.id ?? "signed-out"],
    retry: false,
    mutationFn: async (notificationId: string) => {
      const body = await parseApiResponse(
        await fetch(
          `/api/notifications/${encodeURIComponent(notificationId)}/read`,
          { method: "PATCH" },
        ),
      );
      const parsed = markReadSchema.safeParse(body);
      if (!parsed.success) throw new Error("The server returned an invalid read state.");
      return parsed.data;
    },
    onMutate: async (notificationId) => {
      if (!user) throw new Error("A signed-in user is required.");
      const listKey = notificationKeys.list(user.id);
      const countKey = notificationKeys.unreadCount(user.id);
      await Promise.all([
        queryClient.cancelQueries({ queryKey: listKey }),
        queryClient.cancelQueries({ queryKey: countKey }),
      ]);
      const previousState = queryClient
        .getQueriesData<InfiniteData<NotificationPage, string | null>>({
          queryKey: listKey,
        })
        .flatMap(([, data]) =>
          data?.pages.flatMap((page) =>
            page.notifications
              .filter((notification) => notification.id === notificationId)
              .map((notification) => notification.isRead),
          ) ?? [],
        )[0];
      updateCachedNotification(queryClient, user.id, notificationId, true);
      if (previousState === false) {
        queryClient.setQueryData<number>(countKey, (count) =>
          count === undefined ? undefined : Math.max(0, count - 1),
        );
      }
      return { viewerId: user.id, notificationId, previousState };
    },
    onError: async (error, _notificationId, context) => {
      if (context?.previousState !== undefined) {
        updateCachedNotification(
          queryClient,
          context.viewerId,
          context.notificationId,
          context.previousState,
        );
      }
      notify({
        message:
          error instanceof Error
            ? error.message
            : "Unable to mark this notification as read.",
        variant: "error",
      });
      if (context) {
        await Promise.all([
          queryClient.invalidateQueries({
            queryKey: notificationKeys.list(context.viewerId),
          }),
          queryClient.invalidateQueries({
            queryKey: notificationKeys.unreadCount(context.viewerId),
          }),
        ]);
      }
    },
    onSuccess: async (result, _notificationId, context) => {
      const viewerId = context?.viewerId ?? user?.id;
      if (!viewerId) return;
      updateCachedNotification(queryClient, viewerId, result.id, result.isRead);
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: notificationKeys.list(viewerId),
        }),
        queryClient.invalidateQueries({
          queryKey: notificationKeys.unreadCount(viewerId),
        }),
      ]);
    },
  });
}

/**
 * Marks all server-selected unread IDs without overwriting incoming notifications.
 */
export function useMarkAllNotificationsRead() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { notify } = useToast();

  return useMutation({
    mutationKey: ["notifications-read-all", user?.id ?? "signed-out"],
    retry: false,
    mutationFn: async () => {
      const body = await parseApiResponse(
        await fetch("/api/notifications/read-all", { method: "PATCH" }),
      );
      const parsed = markAllReadSchema.safeParse(body);
      if (!parsed.success) {
        throw new Error("The server returned an invalid mark-all result.");
      }
      return parsed.data;
    },
    onSuccess: async (result) => {
      if (!user) return;
      const changedIds = new Set(result.changedIds);
      queryClient.setQueriesData<InfiniteData<NotificationPage, string | null>>(
        { queryKey: notificationKeys.list(user.id) },
        (cached) =>
          cached
            ? {
                ...cached,
                pages: cached.pages.map((page) => ({
                  ...page,
                  notifications: page.notifications.map((notification) =>
                    changedIds.has(notification.id)
                      ? { ...notification, isRead: true }
                      : notification,
                  ),
                })),
              }
            : cached,
      );
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: notificationKeys.list(user.id),
        }),
        queryClient.invalidateQueries({
          queryKey: notificationKeys.unreadCount(user.id),
        }),
      ]);
      notify({ message: "Notifications marked as read.", variant: "success" });
    },
    onError: (error) => {
      notify({
        message:
          error instanceof Error
            ? error.message
            : "Unable to mark notifications as read.",
        variant: "error",
      });
    },
  });
}
