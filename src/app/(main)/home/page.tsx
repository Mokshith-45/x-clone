"use client";

// Combines post composition with the authenticated chronological Following feed.
import Link from "next/link";
import PostComposer from "@/components/PostComposer";
import ConnectedPostCard from "@/components/ConnectedPostCard";
import PostSkeleton from "@/components/PostSkeleton";
import InfiniteScrollSentinel from "@/components/InfiniteScrollSentinel";
import { useToast } from "@/contexts/toast-context";
import { useCurrentProfile } from "@/hooks/useProfile";
import {
  flattenPostPages,
  useCreatePost,
  useDeletePost,
  useFollowingFeed,
} from "@/hooks/usePosts";

/**
 * Publishes drafts without injecting the owner's posts into a followed-only feed.
 */
export default function HomePage() {
  const profile = useCurrentProfile();
  const feed = useFollowingFeed();
  const createPost = useCreatePost();
  const deletePost = useDeletePost();
  const { notify } = useToast();
  const posts = flattenPostPages(feed.data?.pages);
  const followingCount = feed.data?.pages[0]?.followingCount ?? 0;

  /**
   * Announces success only after the API confirms the post was created.
   */
  async function publish(content: string, image: File | null) {
    const post = await createPost.mutateAsync({ content, image });
    notify({
      message: "Your post was published.",
      variant: "success",
      action: { label: "View post", href: `/post/${post.id}` },
    });
  }

  return (
    <>
      <header className="sticky top-0 z-[1] border-b border-line bg-bg/85 p-4 backdrop-blur">
        <h1 className="text-xl font-extrabold">Home</h1>
      </header>
      <PostComposer
        onPost={publish}
        isSubmitting={createPost.isPending}
        displayName={profile.data?.display_name ?? "Profile"}
        avatarUrl={profile.data?.avatar_url ?? null}
      />

      {feed.isPending ? (
        Array.from({ length: 5 }, (_, index) => <PostSkeleton key={index} />)
      ) : feed.isError && posts.length === 0 ? (
        <section className="flex flex-col items-center gap-3 p-8 text-center">
          <h2 className="text-xl font-extrabold">Timeline unavailable</h2>
          <p className="text-muted">
            We couldn&apos;t load your timeline. Check your connection and try again.
          </p>
          <button
            type="button"
            onClick={() => void feed.refetch()}
            className="rounded-full bg-brand px-5 py-2 font-bold text-white"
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
            hasNextPage={Boolean(feed.hasNextPage)}
            isFetching={feed.isFetchingNextPage}
            isError={feed.isFetchNextPageError}
            onLoadMore={() => {
              if (feed.hasNextPage && !feed.isFetchingNextPage) {
                void feed.fetchNextPage();
              } else if (feed.isFetchNextPageError) {
                void feed.fetchNextPage();
              }
            }}
          />
          {!feed.hasNextPage && !feed.isFetchNextPageError && (
            <p className="p-5 text-center text-sm text-muted">
              You&apos;re all caught up.
            </p>
          )}
        </>
      ) : followingCount === 0 ? (
        <section className="flex flex-col items-center gap-3 p-8 text-center">
          <h2 className="text-2xl font-extrabold">Your timeline is waiting</h2>
          <p className="max-w-sm text-muted">
            Follow people to see their latest posts here.
          </p>
          <Link
            href="/people"
            className="rounded-full bg-brand px-5 py-2 font-bold text-white"
          >
            Find people
          </Link>
        </section>
      ) : (
        <section className="flex flex-col items-center gap-3 p-8 text-center">
          <h2 className="text-xl font-extrabold">Nothing to see yet</h2>
          <p className="max-w-sm text-muted">
            When people you follow publish posts, they will appear here.
          </p>
        </section>
      )}
    </>
  );
}
