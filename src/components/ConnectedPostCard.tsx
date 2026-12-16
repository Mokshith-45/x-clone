"use client";

// Connects a presentation-only PostCard to the shared optimistic like mutation.
import type { ComponentProps } from "react";
import PostCard from "@/components/PostCard";
import { useSetPostLike } from "@/hooks/usePosts";

/**
 * Shares a post's mutation state across every rendered view for the viewer.
 */
export default function ConnectedPostCard(
  props: Omit<ComponentProps<typeof PostCard>, "onLike" | "isLikePending">,
) {
  const like = useSetPostLike(props.post.id);
  return (
    <PostCard
      {...props}
      onLike={like.setLiked}
      isLikePending={like.isPending}
    />
  );
}
