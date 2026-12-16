"use client";

// Presents a real public account and its current relationship action.
import Link from "next/link";
import DefaultAvatar from "@/components/DefaultAvatar";
import FollowButton from "@/components/FollowButton";
import type { AccountSummary } from "@/hooks/useSocial";

/**
 * Displays one directory or discovery account without private auth metadata.
 */
export default function PeopleCard({
  account,
  showBio = false,
}: {
  account: AccountSummary;
  showBio?: boolean;
}) {
  const href = `/u/${encodeURIComponent(account.username)}`;

  return (
    <article className="flex items-start gap-3 border-b border-line p-4">
      <Link href={href} aria-label={`View ${account.display_name}'s profile`}>
        <DefaultAvatar
          src={account.avatar_url}
          name={account.display_name}
          className="size-11"
        />
      </Link>
      <div className="min-w-0 flex-1">
        <Link href={href} className="block truncate font-bold hover:underline">
          {account.display_name}
        </Link>
        <Link href={href} className="block truncate text-sm text-muted hover:underline">
          @{account.username}
        </Link>
        {showBio && account.bio && (
          <p className="mt-2 whitespace-pre-wrap break-words text-sm">
            {account.bio}
          </p>
        )}
      </div>
      <FollowButton
        targetId={account.id}
        targetUsername={account.username}
        initialFollowing={account.isFollowing}
      />
    </article>
  );
}
