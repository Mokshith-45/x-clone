"use client";

// Observes a feed boundary and requests another page with a manual fallback.
import { useCallback, useEffect, useRef } from "react";
import { LoaderCircle } from "lucide-react";

/**
 * Starts pagination near the viewport and keeps an accessible retry/load button.
 */
export default function InfiniteScrollSentinel({
  hasNextPage,
  isFetching,
  isError,
  onLoadMore,
}: {
  hasNextPage: boolean;
  isFetching: boolean;
  isError: boolean;
  onLoadMore: () => void;
}) {
  const sentinelRef = useRef<HTMLDivElement>(null);
  const requestInFlight = useRef(false);

  /**
   * Locks pagination synchronously so repeated observer callbacks cannot race.
   */
  const loadMore = useCallback(() => {
    if (requestInFlight.current || isFetching) return;
    if (!hasNextPage && !isError) return;
    requestInFlight.current = true;
    onLoadMore();
  }, [hasNextPage, isError, isFetching, onLoadMore]);

  useEffect(() => {
    if (!isFetching) requestInFlight.current = false;
    const element = sentinelRef.current;
    if (!element || !hasNextPage || isFetching || isError) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) loadMore();
      },
      { rootMargin: "200px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [hasNextPage, isFetching, isError, loadMore]);

  if (!hasNextPage && !isFetching && !isError) return null;

  return (
    <div
      ref={sentinelRef}
      className="flex min-h-16 flex-col items-center justify-center gap-2 p-4 text-sm text-muted"
    >
      {isFetching ? (
        <span role="status" className="inline-flex items-center gap-2">
          <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
          Loading more posts…
        </span>
      ) : isError ? (
        <p role="alert">More posts could not be loaded.</p>
      ) : null}
      {(hasNextPage || isError) && (
        <button
          type="button"
          disabled={isFetching}
          onClick={loadMore}
          className="rounded-full border border-line px-4 py-2 font-semibold text-brand hover:bg-surface disabled:opacity-50"
        >
          {isError ? "Retry" : isFetching ? "Loading…" : "Load more"}
        </button>
      )}
      {!hasNextPage && !isFetching && isError && (
        <span className="sr-only">There are no more posts to load.</span>
      )}
    </div>
  );
}
