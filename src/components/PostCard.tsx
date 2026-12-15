import {
  BadgeCheck,
  Heart,
  MessageCircle,
  Repeat2,
  Share,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import DefaultAvatar from "@/components/DefaultAvatar";
import type { Post, User } from "@/types";
const age = (t: number) => {
  const m = Math.max(1, Math.floor((Date.now() - t) / 60000));
  return m < 60
    ? `${m}m`
    : m < 1440
      ? `${Math.floor(m / 60)}h`
      : `${Math.floor(m / 1440)}d`;
};
// Displays a post's author, content, and available social actions.
export default function PostCard({
  post,
  author,
  onLike,
  onDelete,
}: {
  post: Post;
  author: User;
  onLike: () => void;
  onDelete?: () => void;
}) {
  return (
    <article className="flex gap-3 border-b border-line p-4 hover:bg-surface/50">
      <Link href={`/u/${author.handle}`} aria-label={author.name} className="shrink-0">
        <DefaultAvatar src={author.avatar} name={author.name} />
      </Link>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1">
          <Link
            href={`/u/${author.handle}`}
            className="truncate font-bold hover:underline"
          >
            {author.name}
          </Link>
          {author.verified && <BadgeCheck className="size-4 text-brand" />}
          <span className="truncate text-muted">
            @{author.handle} · {age(post.createdAt)}
          </span>
          {author.id === "me" && (
            <button
              onClick={() => confirm("Delete this post?") && onDelete?.()}
              aria-label="Delete post"
              className="ml-auto text-muted"
            >
              <Trash2 className="size-4" />
            </button>
          )}
        </div>
        <p className="whitespace-pre-wrap break-words">{post.text}</p>
        {post.image && (
          <img
            src={post.image}
            alt=""
            className="mt-3 rounded-2xl border border-line"
          />
        )}
        <div className="mt-3 flex max-w-md justify-between text-sm text-muted">
          <Link
            href={`/post/${post.id}`}
            aria-label="Replies"
            className="flex gap-1"
          >
            <MessageCircle className="size-4" />
            {post.replies}
          </Link>
          <Repeat2 className="size-4" />
          <button
            onClick={onLike}
            aria-pressed={post.liked}
            aria-label="Like"
            className={`flex gap-1 ${post.liked ? "text-like" : ""}`}
          >
            <Heart className={`size-4 ${post.liked ? "fill-current" : ""}`} />
            {post.likes}
          </button>
          <Share className="size-4" />
        </div>
      </div>
    </article>
  );
}
