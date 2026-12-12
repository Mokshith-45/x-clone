import {
  BadgeCheck,
  Heart,
  MessageCircle,
  Repeat2,
  Share,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { users } from "@/data/mock";
import type { Post } from "@/types";
const age = (t: number) => {
  const m = Math.max(1, Math.floor((Date.now() - t) / 60000));
  return m < 60
    ? `${m}m`
    : m < 1440
      ? `${Math.floor(m / 60)}h`
      : `${Math.floor(m / 1440)}d`;
};
export default function PostCard({
  post,
  onLike,
  onDelete,
}: {
  post: Post;
  onLike: () => void;
  onDelete?: () => void;
}) {
  const u = users.find((x) => x.id === post.authorId) ?? users[0];
  return (
    <article className="flex gap-3 border-b border-line p-4 hover:bg-surface/50">
      <Link href={`/u/${u.handle}`} aria-label={u.name} className="shrink-0">
        <img src={u.avatar} alt="" className="size-10 rounded-full" />
      </Link>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1">
          <Link
            href={`/u/${u.handle}`}
            className="truncate font-bold hover:underline"
          >
            {u.name}
          </Link>
          {u.verified && <BadgeCheck className="size-4 text-brand" />}
          <span className="truncate text-muted">
            @{u.handle} · {age(post.createdAt)}
          </span>
          {u.id === "me" && (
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
