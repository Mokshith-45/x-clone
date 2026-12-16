"use client";

// Renders the shared follow control with an optimistic, viewer-scoped state.
import { useState } from "react";
import { useAuth } from "@/contexts/auth-context";
import { useConfirmation } from "@/contexts/confirmation-context";
import { useToast } from "@/contexts/toast-context";
import { useFollowAction, useFollowStatus } from "@/hooks/useSocial";

/**
 * Toggles a real follow relationship and keeps mobile unfollowing click-based.
 */
export default function FollowButton({
  targetId,
  targetUsername,
  initialFollowing,
  className = "",
}: {
  targetId: string;
  targetUsername: string;
  initialFollowing?: boolean;
  className?: string;
}) {
  const { user } = useAuth();
  const status = useFollowStatus(targetId, initialFollowing);
  const following = status.data ?? false;
  const action = useFollowAction(targetId, following);
  const [hovered, setHovered] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const { confirm } = useConfirmation();
  const { notify } = useToast();

  if (user?.id === targetId) return null;

  /**
   * Requires confirmation before unfollowing and reports only successful changes.
   */
  async function toggleFollow() {
    if (action.isPending || confirming) return;
    if (!following) {
      try {
        await action.mutateAsync(true);
        notify({ message: `You are now following @${targetUsername}.`, variant: "success" });
      } catch {
        return;
      }
      return;
    }

    setConfirming(true);
    try {
      await confirm({
        title: `Unfollow @${targetUsername}?`,
        description:
          "Their posts will no longer appear in your home timeline.",
        confirmLabel: "Unfollow",
        cancelLabel: "Cancel",
        variant: "destructive",
        onConfirm: async () => {
          await action.mutateAsync(false);
          notify({ message: `You unfollowed @${targetUsername}.`, variant: "success" });
        },
      });
    } finally {
      setConfirming(false);
    }
  }

  return (
    <span className="inline-flex flex-col items-end gap-1">
      <button
        type="button"
        aria-pressed={following}
        aria-label={following ? "Unfollow account" : "Follow account"}
        disabled={status.isPending || action.isPending || confirming}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onClick={() => void toggleFollow()}
        className={`min-w-24 rounded-full border border-line px-4 py-1.5 text-sm font-bold transition-colors disabled:opacity-50 ${
          following
            ? "bg-transparent hover:border-red-500 hover:text-red-500"
            : "bg-text text-bg hover:opacity-85"
        } ${className}`}
      >
        {action.isPending || confirming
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
