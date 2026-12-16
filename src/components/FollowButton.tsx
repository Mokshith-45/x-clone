"use client";

// Renders the shared follow control with an optimistic, viewer-scoped state.
import { useState } from "react";
import { useAuth } from "@/contexts/auth-context";
import { useFollowAction, useFollowStatus } from "@/hooks/useSocial";

/**
 * Toggles a real follow relationship and keeps mobile unfollowing click-based.
 */
export default function FollowButton({
  targetId,
  initialFollowing,
  className = "",
}: {
  targetId: string;
  initialFollowing?: boolean;
  className?: string;
}) {
  const { user } = useAuth();
  const status = useFollowStatus(targetId, initialFollowing);
  const following = status.data ?? false;
  const action = useFollowAction(targetId, following);
  const [hovered, setHovered] = useState(false);

  if (user?.id === targetId) return null;

  return (
    <span className="inline-flex flex-col items-end gap-1">
      <button
        type="button"
        aria-pressed={following}
        aria-label={following ? "Unfollow account" : "Follow account"}
        disabled={status.isPending || action.isPending}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onClick={() => action.mutate(!following)}
        className={`min-w-24 rounded-full border border-line px-4 py-1.5 text-sm font-bold transition-colors disabled:opacity-50 ${
          following
            ? "bg-transparent hover:border-red-500 hover:text-red-500"
            : "bg-text text-bg hover:opacity-85"
        } ${className}`}
      >
        {action.isPending
          ? "Saving…"
          : following
            ? hovered
              ? "Unfollow"
              : "Following"
            : "Follow"}
      </button>
      {action.isError && (
        <span role="alert" className="max-w-40 text-right text-xs text-red-500">
          {action.error.message}
        </span>
      )}
    </span>
  );
}
