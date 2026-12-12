"use client";
import { Button } from "@/components/ui/button";
import { usePosts } from "@/hooks/usePosts";
export default function FollowButton({ id }: { id: string }) {
  const { following, follow } = usePosts();
  const on = following.includes(id);
  return (
    <Button
      variant={on ? "outline" : "solid"}
      aria-pressed={on}
      onClick={() => follow(id)}
    >
      {on ? "Following" : "Follow"}
    </Button>
  );
}
