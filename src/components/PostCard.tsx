"use client";

// Renders a real post with profile navigation and owner-only confirmed deletion.
import { useRef, useState } from "react";
import { MessageCircle, MoreHorizontal, Trash2 } from "lucide-react";
import Link from "next/link";
import DefaultAvatar from "@/components/DefaultAvatar";
import LikeButton from "@/components/LikeButton";
import { useConfirmation } from "@/contexts/confirmation-context";
import { formatPostAge } from "@/lib/format-post-time";
import type { PostWithAuthor } from "@/lib/posts/contracts";

/**
 * Presents escaped post text, an optional image, and only supported actions.
 */
export default function PostCard({
  post,
  onDelete,
  onLike,
  isLikePending = false,
  detail = false,
}: {
  post: PostWithAuthor;
  onDelete?: () => Promise<void>;
  onLike?: (liked: boolean) => void;
  isLikePending?: boolean;
  detail?: boolean;
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const menuRef = useRef<HTMLDetailsElement>(null);
  const { confirm } = useConfirmation();
  const authorUrl = `/u/${encodeURIComponent(post.author.username)}`;

  /**
   * Requires explicit confirmation and waits for deletion before closing the dialog.
   */
  async function deletePost() {
    if (!onDelete) return;
    await confirm({
      title: "Delete post?",
      description:
        "This can't be undone and it will be removed from your profile and timelines.",
      confirmLabel: "Delete",
      cancelLabel: "Cancel",
      variant: "destructive",
      onConfirm: onDelete,
    });
  }

  const fullTimestamp = new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(post.created_at));

  return (
    <article className="flex gap-3 border-b border-line p-4 hover:bg-surface/40">
      <Link
        href={authorUrl}
        aria-label={`View ${post.author.display_name}'s profile`}
        className="shrink-0"
      >
        <DefaultAvatar
          src={post.author.avatar_url}
          name={post.author.display_name}
        />
      </Link>
      <div className="min-w-0 flex-1">
        <header className="flex min-w-0 items-center gap-1">
          <Link
            href={authorUrl}
            className="truncate font-bold hover:underline"
          >
            {post.author.display_name}
          </Link>
          <Link
            href={authorUrl}
            className="hidden truncate text-sm text-muted hover:underline sm:inline"
          >
            @{post.author.username}
          </Link>
          <span aria-hidden="true" className="text-muted">·</span>
          <time
            dateTime={post.created_at}
            title={fullTimestamp}
            className="shrink-0 text-sm text-muted"
          >
            {formatPostAge(post.created_at)}
          </time>
          {post.isOwner && onDelete && (
            <details
              ref={menuRef}
              className="relative ml-auto"
            >
              <summary
                aria-label="Post actions"
                className="list-none cursor-pointer rounded-full p-2 text-muted hover:bg-surface [&::-webkit-details-marker]:hidden"
              >
                <MoreHorizontal aria-hidden="true" size={18} />
              </summary>
              <div className="absolute right-0 top-full z-10 min-w-40 rounded-xl border border-line bg-bg p-1 shadow-xl">
                <button
                  type="button"
                  onClick={() => {
                    if (menuRef.current) menuRef.current.open = false;
                    void deletePost();
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold text-red-500 hover:bg-surface"
                >
                  <Trash2 aria-hidden="true" size={16} />
                  Delete post
                </button>
              </div>
            </details>
          )}
        </header>
        <Link
          href={`/post/${encodeURIComponent(post.id)}`}
          className="block rounded-sm focus-visible:outline"
          aria-label="Open post"
        >
          {post.content && (
            <p className="mt-1 whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
              {post.content}
            </p>
          )}
          {post.image_url && (
            <div className="mt-3 overflow-hidden rounded-2xl border border-line bg-surface">
              {imageFailed ? (
                <p className="p-6 text-sm text-muted">
                  This post image could not be loaded.
                </p>
              ) : (
                <img
                  src={post.image_url}
                  alt={`Image posted by ${post.author.display_name}`}
                  loading="lazy"
                  onError={() => setImageFailed(true)}
                  className="max-h-[36rem] w-full object-contain"
                />
              )}
            </div>
          )}
        </Link>
        {detail ? (
          <p className="mt-3 text-sm text-muted">{fullTimestamp}</p>
        ) : (
          <Link
            href={`/post/${encodeURIComponent(post.id)}`}
            className="mt-3 inline-block text-sm text-muted hover:text-brand"
          >
            View post
          </Link>
        )}
        <div className="mt-2 flex items-center gap-6">
          <LikeButton
            isLiked={post.engagement.isLikedByViewer}
            likeCount={post.engagement.likeCount}
            isPending={isLikePending}
            onLike={onLike}
          />
          <Link
            href={`/post/${encodeURIComponent(post.id)}?reply=1`}
            aria-label={`Reply to post; ${post.engagement.replyCount} ${
              post.engagement.replyCount === 1 ? "reply" : "replies"
            }`}
            className="inline-flex min-h-11 min-w-11 items-center gap-2 rounded-full px-2 text-sm text-muted transition-colors hover:text-brand focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand motion-reduce:transition-none"
          >
            <MessageCircle aria-hidden="true" size={18} />
            <span>{post.engagement.replyCount.toLocaleString()}</span>
          </Link>
        </div>
      </div>
    </article>
  );
}
