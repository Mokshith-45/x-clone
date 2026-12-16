"use client";

// Renders real accounts in a stable, paginated directory for desktop and mobile.
import PeopleCard from "@/components/PeopleCard";
import { useAccountDirectory } from "@/hooks/useSocial";

/**
 * Displays directory loading, empty, retry, and load-more states.
 */
export default function PeopleDirectory() {
  const directory = useAccountDirectory();
  const accounts = directory.data?.pages.flatMap((page) => page.accounts) ?? [];

  if (directory.isPending) {
    return (
      <div className="space-y-4 p-4" aria-label="Loading people">
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className="h-16 animate-pulse rounded-xl bg-surface" />
        ))}
      </div>
    );
  }

  if (directory.isError && accounts.length === 0) {
    return (
      <section className="p-6">
        <p className="text-muted">People could not be loaded.</p>
        <button
          type="button"
          onClick={() => void directory.refetch()}
          className="mt-3 rounded-full bg-brand px-4 py-2 font-bold text-white"
        >
          Try again
        </button>
      </section>
    );
  }

  if (accounts.length === 0) {
    return (
      <section className="p-8 text-center">
        <h2 className="text-xl font-extrabold">No other accounts yet.</h2>
        <p className="mt-2 text-muted">
          When more people join, you will be able to discover and follow them here.
        </p>
      </section>
    );
  }

  return (
    <section>
      {accounts.map((account) => (
        <PeopleCard key={account.id} account={account} showBio />
      ))}
      {directory.isError && (
        <div className="p-4" role="alert">
          <p className="text-sm text-muted">More accounts could not be loaded.</p>
          <button
            type="button"
            onClick={() => void directory.refetch()}
            className="mt-2 text-sm font-bold text-brand"
          >
            Retry
          </button>
        </div>
      )}
      {directory.hasNextPage && (
        <button
          type="button"
          disabled={directory.isFetchingNextPage}
          onClick={() => void directory.fetchNextPage()}
          className="w-full p-4 font-bold text-brand hover:bg-surface disabled:opacity-50"
        >
          {directory.isFetchingNextPage ? "Loading…" : "Load more"}
        </button>
      )}
    </section>
  );
}
