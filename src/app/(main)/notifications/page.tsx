"use client";

// Displays the authenticated user's real notification history and read controls.
import NotificationFeed from "@/components/NotificationFeed";
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
  useUnreadNotificationCount,
} from "@/hooks/useNotifications";

/**
 * Renders cursor pages, empty/error states, and database-backed unread actions.
 */
export default function NotificationsPage() {
  const notificationsQuery = useNotifications();
  const unreadCount = useUnreadNotificationCount();
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();
  const notifications = notificationsQuery.data?.pages.flatMap(
    (page) => page.notifications,
  ) ?? [];
  const uniqueNotifications = [
    ...new Map(notifications.map((notification) => [notification.id, notification])).values(),
  ];

  /**
   * Marks the selected row before the notification item navigates to its target.
   */
  function markOneAsRead(notificationId: string) {
    return markRead.mutateAsync(notificationId);
  }

  return (
    <>
      <header className="sticky top-0 z-[1] flex items-center justify-between gap-3 border-b border-line bg-bg/85 p-4 backdrop-blur">
        <div>
          <h1 className="text-xl font-extrabold">Notifications</h1>
          {unreadCount.data !== undefined && (
            <p className="text-sm text-muted">
              {unreadCount.data} unread{" "}
              {unreadCount.data === 1 ? "notification" : "notifications"}
            </p>
          )}
        </div>
        <button
          type="button"
          disabled={
            unreadCount.data === undefined ||
            unreadCount.data === 0 ||
            markAllRead.isPending
          }
          onClick={() => markAllRead.mutate()}
          className="rounded-full px-3 py-2 text-sm font-bold text-brand hover:bg-surface disabled:cursor-not-allowed disabled:opacity-50"
        >
          {markAllRead.isPending ? "Marking…" : "Mark all as read"}
        </button>
      </header>

      {unreadCount.isError && (
        <p role="alert" className="border-b border-line p-4 text-sm text-muted">
          The unread count is unavailable. Notifications can still be viewed.
        </p>
      )}

      <NotificationFeed
        notifications={uniqueNotifications}
        isPending={notificationsQuery.isPending}
        isError={notificationsQuery.isError}
        hasNextPage={Boolean(notificationsQuery.hasNextPage)}
        isFetchingNextPage={notificationsQuery.isFetchingNextPage}
        isNextPageError={notificationsQuery.isFetchNextPageError}
        isMarkingRead={markRead.isPending}
        onMarkRead={markOneAsRead}
        onRetry={() => void notificationsQuery.refetch()}
        onLoadMore={() => {
          if (
            notificationsQuery.hasNextPage &&
            !notificationsQuery.isFetchingNextPage
          ) {
            void notificationsQuery.fetchNextPage();
          }
        }}
      />
    </>
  );
}
