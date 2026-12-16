"use client";

// Adds database-backed account discovery to the authenticated right sidebar.
import Link from "next/link";
import PeopleCard from "@/components/PeopleCard";
import { usePeopleSuggestions } from "@/hooks/useSocial";

/**
 * Shows up to five newest accounts the viewer has not already followed.
 */
export default function WhoToFollow() {
  const suggestions = usePeopleSuggestions();

  return (
    <section className="mt-4 overflow-hidden rounded-2xl border border-line">
      <h2 className="px-4 pt-4 text-xl font-extrabold">Who to follow</h2>
      {suggestions.isPending ? (
        <div className="space-y-4 p-4" aria-label="Loading suggested accounts">
          {[0, 1, 2].map((item) => (
            <div key={item} className="flex animate-pulse items-center gap-3">
              <span className="size-10 rounded-full bg-surface" />
              <span className="h-4 flex-1 rounded bg-surface" />
            </div>
          ))}
        </div>
      ) : suggestions.isError ? (
        <div className="p-4">
          <p className="text-sm text-muted">Accounts could not be loaded.</p>
          <button
            type="button"
            onClick={() => void suggestions.refetch()}
            className="mt-2 text-sm font-bold text-brand"
          >
            Try again
          </button>
        </div>
      ) : suggestions.data.length === 0 ? (
        <div className="p-4">
          <p className="text-sm text-muted">
            No new suggestions right now. Explore the directory to find more
            people.
          </p>
          <Link
            href="/people"
            className="mt-2 inline-block text-sm font-bold text-brand hover:underline"
          >
            Browse people
          </Link>
        </div>
      ) : (
        <>
          {suggestions.data.slice(0, 5).map((account) => (
            <PeopleCard key={account.id} account={account} />
          ))}
          {suggestions.data.length > 5 && (
            <Link
              href="/people"
              className="block p-4 text-sm font-bold text-brand hover:bg-surface"
            >
              Show more
            </Link>
          )}
        </>
      )}
    </section>
  );
}
