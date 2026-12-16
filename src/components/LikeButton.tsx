"use client";

// Renders the accessible, presentation-only like action for one post.
import { Heart } from "lucide-react";

/**
 * Displays the viewer's real like state and delegates the desired state change.
 */
export default function LikeButton({
  isLiked,
  likeCount,
  isPending = false,
  onLike,
}: {
  isLiked: boolean;
  likeCount: number;
  isPending?: boolean;
  onLike?: (liked: boolean) => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={isLiked}
      aria-label={`${isLiked ? "Unlike" : "Like"} post; ${likeCount} ${
        likeCount === 1 ? "like" : "likes"
      }`}
      disabled={isPending || !onLike}
      onClick={() => onLike?.(!isLiked)}
      className="group inline-flex min-h-11 min-w-11 items-center gap-2 rounded-full px-2 text-sm text-muted transition-colors hover:text-[#f91880] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-wait disabled:opacity-70 motion-reduce:transition-none"
    >
      <Heart
        aria-hidden="true"
        size={18}
        className={`transition-transform group-hover:scale-110 group-active:scale-125 motion-reduce:transition-none ${
          isLiked ? "fill-[#f91880] text-[#f91880]" : ""
        }`}
      />
      <span>{likeCount.toLocaleString()}</span>
      {isPending && <span className="sr-only">Updating like</span>}
    </button>
  );
}
