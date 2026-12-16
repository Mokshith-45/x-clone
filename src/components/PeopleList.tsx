"use client";

// Loads a user's real follower or following list with batched profile lookups.
import { useParams } from "next/navigation";
import PeopleCard from "@/components/PeopleCard";
import { useProfileByUsername } from "@/hooks/useProfile";
import { useRelatedPeople } from "@/hooks/useSocial";

/**
 * Displays a paginated relationship list without reversing its follow direction.
 */
export default function PeopleList({ direction }: { direction: "followers" | "following" }) {
  const { handle } = useParams<{ handle: string }>();
  const profileQuery = useProfileByUsername(handle);
  const people = useRelatedPeople(profileQuery.data?.id, direction);
  const accounts = people.data?.pages.flatMap((page) => page.accounts) ?? [];
  const title = direction === "followers" ? "Followers" : "Following";

  if (profileQuery.isPending) {
    return (
      <div className="space-y-4 p-4" aria-label={`Loading ${title.toLowerCase()}`}>
        {[0, 1, 2].map((item) => (
          <div key={item} className="h-16 animate-pulse rounded-xl bg-surface" />
        ))}
      </div>
    );
  }
  if (profileQuery.isError) {
    return (
      <section className="p-6" role="alert">
        <h1 className="text-xl font-extrabold">{title} unavailable</h1>
        <p className="mt-2 text-muted">We couldn&apos;t load this list.</p>
        <button
          type="button"
          onClick={() => {
            void profileQuery.refetch();
            void people.refetch();
          }}
          className="mt-3 font-bold text-brand"
        >
          Try again
        </button>
      </section>
    );
  }
  if (!profileQuery.data) {
    return <p className="p-6 text-muted">That profile could not be found.</p>;
  }
  if (people.isPending) {
    return (
      <div className="space-y-4 p-4" aria-label={`Loading ${title.toLowerCase()}`}>
        {[0, 1, 2].map((item) => (
          <div key={item} className="h-16 animate-pulse rounded-xl bg-surface" />
        ))}
      </div>
    );
  }
  if (people.isError) {
    return (
      <section className="p-6" role="alert">
        <h1 className="text-xl font-extrabold">{title} unavailable</h1>
        <p className="mt-2 text-muted">We couldn&apos;t load this list.</p>
        <button
          type="button"
          onClick={() => void people.refetch()}
          className="mt-3 font-bold text-brand"
        >
          Try again
        </button>
      </section>
    );
  }

  return (
    <>
      <header className="border-b border-line p-4">
        <h1 className="text-xl font-extrabold">{title}</h1>
        <p className="text-sm text-muted">@{profileQuery.data.username}</p>
      </header>
      {accounts.length === 0 ? (
        <p className="p-6 text-muted">No {title.toLowerCase()} yet.</p>
      ) : (
        accounts.map((account) => <PeopleCard key={account.id} account={account} showBio />)
      )}
      {people.hasNextPage && (
        <button
          type="button"
          disabled={people.isFetchingNextPage}
          onClick={() => void people.fetchNextPage()}
          className="w-full p-4 font-bold text-brand disabled:opacity-50"
        >
          {people.isFetchingNextPage ? "Loading…" : "Load more"}
        </button>
      )}
    </>
  );
}
