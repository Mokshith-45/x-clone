"use client";

// Loads an actual post detail with owner deletion and unavailable-state handling.
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import ConnectedPostCard from "@/components/ConnectedPostCard";
import PostSkeleton from "@/components/PostSkeleton";
import ReplyCard from "@/components/ReplyCard";
import ReplyComposer from "@/components/ReplyComposer";
import { useAuth } from "@/contexts/auth-context";
import { useCurrentProfile } from "@/hooks/useProfile";
import {
  updatePostEngagementCaches,
  useDeletePost,
  usePostDetail,
} from "@/hooks/usePosts";
import {
  replyKeys,
  useCreateReply,
  useDeleteReply,
  useReplies,
} from "@/hooks/useReplies";
import type { ReplyWithAuthor } from "@/lib/replies/contracts";

/**
 * Shows one authenticated post and returns its owner to a valid profile after deletion.
 */
export default function Detail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const currentProfile = useCurrentProfile();
  const query = usePostDetail(id);
  const deletePost = useDeletePost();
  const repliesQuery = useReplies(id);
  const createReply = useCreateReply(id);
  const deleteReply = useDeleteReply(id);
  const shouldFocusReply = searchParams.get("reply") === "1";
  const viewerId = user?.id;
  const [submittedReplies, setSubmittedReplies] = useState<{
    postId: string;
    replies: ReplyWithAuthor[];
  }>({ postId: id, replies: [] });
  const latestReplyCount = repliesQuery.data?.pages[0]?.replyCount;

  useEffect(() => {
    if (!shouldFocusReply || !query.data?.id) return;
    const composer = document.getElementById("reply-composer-input");
    composer?.scrollIntoView({ block: "center" });
    composer?.focus({ preventScroll: true });
  }, [currentProfile.data?.id, id, query.data?.id, shouldFocusReply]);

  useEffect(() => {
    if (!viewerId || !id || latestReplyCount === undefined) return;
    updatePostEngagementCaches(queryClient, viewerId, id, (post) =>
      post.engagement.replyCount === latestReplyCount
        ? post
        : {
            ...post,
            engagement: {
              ...post.engagement,
              replyCount: latestReplyCount,
            },
          },
    );
  }, [id, latestReplyCount, queryClient, viewerId]);

  /**
   * Keeps a newly created reply visible without changing cursor page boundaries.
   */
  async function publishReply(content: string) {
    const result = await createReply.mutateAsync(content);
    setSubmittedReplies((current) => ({
      postId: id,
      replies: [
        ...(current.postId === id ? current.replies : []),
        result.reply,
      ],
    }));
  }

  /**
   * Removes a locally pinned reply after the server confirms its deletion.
   */
  async function removeReply(replyId: string) {
    await deleteReply.mutateAsync(replyId);
    setSubmittedReplies((current) => ({
      postId: id,
      replies: current.replies.filter((reply) => reply.id !== replyId),
    }));
  }

  if (query.isPending) return <PostSkeleton />;
  if (query.isError) {
    return (
      <>
        <Link href="/home" className="flex items-center gap-3 p-4 font-bold">
          <ArrowLeft aria-hidden="true" />
          Home
        </Link>
        <section className="flex flex-col gap-3 p-6">
          <h1 className="text-xl font-extrabold">Post unavailable</h1>
          <p className="text-muted">
            {query.error.message.includes("could not be found")
              ? "This post may have been deleted or the address is invalid."
              : "We couldn't load this post. Check your connection and try again."}
          </p>
          <button
            type="button"
            onClick={() => void query.refetch()}
            className="w-fit rounded-full bg-brand px-5 py-2 font-bold text-white"
          >
            Try again
          </button>
        </section>
      </>
    );
  }
  if (!query.data) return <p className="p-6 text-muted">This post could not be found.</p>;

  const post = query.data;
  return (
    <>
      <header className="sticky top-0 z-[1] flex items-center gap-5 border-b border-line bg-bg/85 p-4 backdrop-blur">
        <button
          type="button"
          onClick={() => router.back()}
          aria-label="Go back"
          className="rounded-full p-2 hover:bg-surface"
        >
          <ArrowLeft aria-hidden="true" />
        </button>
        <h1 className="text-xl font-extrabold">Post</h1>
      </header>
      <ConnectedPostCard
        post={post}
        detail
        onDelete={
          post.isOwner
            ? async () => {
                await deletePost.mutateAsync(post);
                router.replace(`/u/${encodeURIComponent(post.author.username)}`);
                router.refresh();
              }
            : undefined
        }
      />
      {currentProfile.data && (
        <ReplyComposer
          username={post.author.username}
          displayName={currentProfile.data.display_name}
          avatarUrl={currentProfile.data.avatar_url}
          isSubmitting={createReply.isPending}
          onSubmit={publishReply}
        />
      )}
      <section aria-label="Replies">
        <h2 className="border-b border-line p-4 text-lg font-extrabold">
          Replies
        </h2>
        {repliesQuery.isPending ? (
          <div role="status" className="space-y-4 p-5 text-sm text-muted">
            Loading replies…
          </div>
        ) : repliesQuery.isError && !repliesQuery.data ? (
          <div className="flex flex-col items-center gap-3 p-6 text-center">
            <p role="alert" className="text-muted">
              Replies could not be loaded.
            </p>
            <button
              type="button"
              onClick={() => void repliesQuery.refetch()}
              className="font-bold text-brand"
            >
              Retry
            </button>
          </div>
        ) : (
          <>
            {repliesQuery.isError && (
              <p role="alert" className="p-4 text-sm text-red-500">
                More replies could not be loaded. You can retry below.
              </p>
            )}
            {(() => {
              const fromPages =
                repliesQuery.data?.pages.flatMap((page) => page.replies) ?? [];
              const localReplies =
                submittedReplies.postId === id ? submittedReplies.replies : [];
              const unique = new Map(
                [...fromPages, ...localReplies].map((reply) => [reply.id, reply]),
              );
              const ordered = [...unique.values()].sort((left, right) => {
                const timestamp =
                  new Date(left.created_at).getTime() -
                  new Date(right.created_at).getTime();
                return timestamp || left.id.localeCompare(right.id);
              });

              return ordered.length ? (
                ordered.map((reply) => (
                  <ReplyCard
                    key={reply.id}
                    reply={reply}
                    isDeleting={deleteReply.isPending}
                    onDelete={
                      reply.isOwner
                        ? () => removeReply(reply.id)
                        : undefined
                    }
                  />
                ))
              ) : (
                <div className="flex flex-col items-center gap-2 p-8 text-center">
                  <h3 className="font-bold">No replies yet</h3>
                  <p className="text-sm text-muted">
                    Start the conversation with a reply.
                  </p>
                </div>
              );
            })()}
            {(repliesQuery.hasNextPage || repliesQuery.isFetchNextPageError) && (
              <div className="flex justify-center p-4">
                <button
                  type="button"
                  disabled={repliesQuery.isFetchingNextPage}
                  onClick={() => {
                    if (repliesQuery.hasNextPage || repliesQuery.isFetchNextPageError) {
                      void repliesQuery.fetchNextPage();
                    }
                  }}
                  className="rounded-full border border-line px-5 py-2 font-semibold text-brand disabled:opacity-50"
                >
                  {repliesQuery.isFetchingNextPage
                    ? "Loading replies…"
                    : repliesQuery.isFetchNextPageError
                      ? "Retry loading replies"
                      : "Load more replies"}
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </>
  );
}
