"use client";

// Renders authenticated public profiles with real counts and relationship actions.
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import DefaultAvatar from "@/components/DefaultAvatar";
import EditProfileDialog from "@/components/EditProfileDialog";
import FollowButton from "@/components/FollowButton";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/auth-context";
import { useCurrentProfile, useProfileByUsername } from "@/hooks/useProfile";
import { useProfileCounts } from "@/hooks/useSocial";
import {
  flattenPostPages,
  useDeletePost,
  useProfilePostCount,
  useProfilePosts,
} from "@/hooks/usePosts";
import ConnectedPostCard from "@/components/ConnectedPostCard";
import PostSkeleton from "@/components/PostSkeleton";
import InfiniteScrollSentinel from "@/components/InfiniteScrollSentinel";

/**
 * Loads an account by username and redirects the owner after username changes.
 */
export default function Profile() {
  const { handle } = useParams<{ handle: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const ownProfile = useCurrentProfile();
  const profileQuery = useProfileByUsername(handle);
  const profile = profileQuery.data;
  const counts = useProfileCounts(profile?.id);
  const postsQuery = useProfilePosts(profile?.id);
  const postCount = useProfilePostCount(profile?.id);
  const deletePost = useDeletePost();
  const posts = flattenPostPages(postsQuery.data?.pages);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    if (
      profile &&
      user &&
      profile.id === user.id &&
      profile.username.toLowerCase() !== handle.toLowerCase()
    ) {
      router.replace(`/u/${encodeURIComponent(profile.username)}`);
    }
  }, [handle, profile, router, user]);

  if (profileQuery.isPending || ownProfile.isPending) {
    return <p className="p-6 text-muted">Loading profile…</p>;
  }
  if (profileQuery.isError || ownProfile.isError) {
    return (
      <section className="flex flex-col gap-3 p-4">
        <h1 className="text-xl font-extrabold">Profile unavailable</h1>
        <p className="text-muted">
          We couldn&apos;t load this profile. Check your connection and try again.
        </p>
        <Button type="button" className="w-fit" onClick={() => void profileQuery.refetch()}>
          Try again
        </Button>
      </section>
    );
  }
  if (!profile) {
    return <p className="p-6 text-muted">That profile could not be found.</p>;
  }

  const isOwnProfile = user?.id === profile.id;
  const joined = new Intl.DateTimeFormat(undefined, {
    month: "long",
    year: "numeric",
  }).format(new Date(profile.created_at));

  return (
    <>
      <header className="sticky top-0 z-[1] flex items-center gap-6 border-b border-line bg-bg/85 p-3 backdrop-blur">
        <button
          type="button"
          onClick={() => router.back()}
          aria-label="Go back"
          className="rounded-full p-2 hover:bg-surface"
        >
          <ArrowLeft aria-hidden="true" />
        </button>
        <div className="min-w-0">
          <h1 className="truncate text-lg font-extrabold">{profile.display_name}</h1>
          <p className="text-xs text-muted">@{profile.username}</p>
        </div>
      </header>
      <div aria-hidden="true" className="h-36 bg-surface" />
      <section className="border-b border-line p-4">
        <div className="flex min-h-16 items-start justify-between gap-3">
          <DefaultAvatar
            src={profile.avatar_url}
            name={profile.display_name}
            className="-mt-16 size-24 border-4 border-bg"
          />
          {isOwnProfile ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => setEditing(true)}
            >
              Edit profile
            </Button>
          ) : (
            <FollowButton
              targetId={profile.id}
              targetUsername={profile.username}
              className="px-5 py-2"
            />
          )}
        </div>
        <h2 className="mt-3 text-xl font-extrabold">{profile.display_name}</h2>
        <p className="text-muted">@{profile.username}</p>
        <p className="my-3 whitespace-pre-wrap break-words">
          {profile.bio?.trim() || "No bio yet."}
        </p>
        <p className="flex items-center gap-2 text-sm text-muted">
          <span aria-hidden="true">◷</span>
          <span>Joined {joined}</span>
        </p>
        {counts.isError ? (
          <p role="alert" className="mt-3 text-sm text-muted">
            Follower counts are currently unavailable.
          </p>
        ) : (
          <div className="mt-3 flex gap-5">
            <Link
              href={`/u/${encodeURIComponent(profile.username)}/following`}
              className="text-sm hover:underline"
            >
              <strong>{counts.data?.following ?? "—"}</strong>{" "}
              <span className="text-muted">Following</span>
            </Link>
            <Link
              href={`/u/${encodeURIComponent(profile.username)}/followers`}
              className="text-sm hover:underline"
            >
              <strong>{counts.data?.followers ?? "—"}</strong>{" "}
              <span className="text-muted">
                {counts.data?.followers === 1 ? "Follower" : "Followers"}
              </span>
            </Link>
          </div>
        )}
      </section>
      <section>
        <header className="border-b border-line p-4">
          <h2 className="font-extrabold">Posts</h2>
          <p className="text-sm text-muted">
            {postCount.isPending
              ? "Loading post count…"
              : postCount.isError
                ? "Post count unavailable"
                : `${postCount.data} ${postCount.data === 1 ? "post" : "posts"}`}
          </p>
        </header>
        {postsQuery.isPending ? (
          Array.from({ length: 3 }, (_, index) => <PostSkeleton key={index} />)
        ) : postsQuery.isError && posts.length === 0 ? (
          <section className="p-6 text-center">
            <p className="text-muted">Posts could not be loaded.</p>
            <button
              type="button"
              onClick={() => void postsQuery.refetch()}
              className="mt-3 font-bold text-brand"
            >
              Retry
            </button>
          </section>
        ) : posts.length ? (
          <>
            {posts.map((post) => (
              <ConnectedPostCard
                key={post.id}
                post={post}
                onDelete={async () => {
                  await deletePost.mutateAsync(post);
                }}
              />
            ))}
            <InfiniteScrollSentinel
              hasNextPage={Boolean(postsQuery.hasNextPage)}
              isFetching={postsQuery.isFetchingNextPage}
              isError={postsQuery.isFetchNextPageError}
              onLoadMore={() => {
                if (postsQuery.hasNextPage && !postsQuery.isFetchingNextPage) {
                  void postsQuery.fetchNextPage();
                } else if (postsQuery.isFetchNextPageError) {
                  void postsQuery.fetchNextPage();
                }
              }}
            />
          </>
        ) : (
          <p className="p-8 text-center text-muted">
            {isOwnProfile
              ? "No posts yet. Share your first post."
              : `@${profile.username} hasn't posted yet.`}
          </p>
        )}
      </section>
      {isOwnProfile && editing && (
        <EditProfileDialog
          open
          profile={profile}
          onOpenChange={setEditing}
        />
      )}
    </>
  );
}
