"use client";

// Renders notification loading, empty, error, pagination, and populated states.
import NotificationItem from "@/components/NotificationItem";
import type { SocialNotification } from "@/lib/notifications/contracts";

/**
 * Presents notification data without requiring an authenticated session in Storybook.
 */
export default function NotificationFeed({
  notifications,
  isPending,
  isError,
  hasNextPage,
  isFetchingNextPage,
  isNextPageError,
  isMarkingRead,
  onMarkRead,
  onRetry,
  onLoadMore,
}: {
  notifications: SocialNotification[];
  isPending: boolean;
  isError: boolean;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  isNextPageError: boolean;
  isMarkingRead: boolean;
  onMarkRead: (notificationId: string) => Promise<unknown>;
  onRetry: () => void;
  onLoadMore: () => void;
}) {
  if (isPending) {
    return (
      <div role="status" aria-label="Loading notifications">
        {Array.from({ length: 5 }, (_, index) => (
          <div
            key={index}
            className="flex animate-pulse gap-3 border-b border-line p-5 motion-reduce:animate-none"
          >
            <span className="size-9 rounded-full bg-surface" />
            <span className="h-10 flex-1 rounded-lg bg-surface" />
          </div>
        ))}
      </div>
    );
  }

  if (isError && !notifications.length) {
    return (
      <section className="flex flex-col items-center gap-3 p-8 text-center">
        <h2 className="text-xl font-bold">Notifications unavailable</h2>
        <p role="alert" className="text-muted">
          We couldn&apos;t load your notifications. Check your connection and try again.
        </p>
        <button
          type="button"
          onClick={onRetry}
          className="rounded-full bg-brand px-5 py-2 font-bold text-white"
        >
          Retry
        </button>
      </section>
    );
  }

  if (!notifications.length) {
    return (
      <section className="flex flex-col items-center gap-3 p-10 text-center">
        <h2 className="text-xl font-bold">You&apos;re all caught up</h2>
        <p className="max-w-sm text-muted">
          When someone follows you, likes your posts or replies to them, you&apos;ll see it here.
        </p>
      </section>
    );
  }

  return (
    <>
      {notifications.map((notification) => (
        <NotificationItem
          key={notification.id}
          notification={notification}
          onMarkRead={onMarkRead}
          isMarkingRead={isMarkingRead}
        />
      ))}
      {isNextPageError && (
        <p role="alert" className="p-4 text-center text-sm text-red-500">
          More notifications could not be loaded.
        </p>
      )}
      {(hasNextPage || isNextPageError) && (
        <div className="flex justify-center p-4">
          <button
            type="button"
            disabled={isFetchingNextPage}
            onClick={onLoadMore}
            className="rounded-full border border-line px-5 py-2 font-semibold text-brand disabled:opacity-50"
          >
            {isFetchingNextPage
              ? "Loading notifications…"
              : isNextPageError
                ? "Retry"
                : "Load more"}
          </button>
        </div>
      )}
    </>
  );
}
