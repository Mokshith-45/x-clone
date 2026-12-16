"use client";

// Renders one real notification with safe destinations and read-state actions.
import { Heart, MessageCircle, UserPlus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { MouseEvent } from "react";
import DefaultAvatar from "@/components/DefaultAvatar";
import { formatPostAge } from "@/lib/format-post-time";
import type { SocialNotification } from "@/lib/notifications/contracts";

const kinds = {
  follow: { Icon: UserPlus, action: "followed you.", color: "text-brand" },
  like: { Icon: Heart, action: "liked your post.", color: "text-[#f91880]" },
  reply: { Icon: MessageCircle, action: "replied to your post.", color: "text-brand" },
} as const;

/**
 * Links each notification to a valid profile or post and exposes mark-as-read.
 */
export default function NotificationItem({
  notification,
  onMarkRead,
  isMarkingRead = false,
}: {
  notification: SocialNotification;
  onMarkRead: (notificationId: string) => Promise<unknown>;
  isMarkingRead?: boolean;
}) {
  const router = useRouter();
  const { Icon, action, color } = kinds[notification.type];
  const actorUrl = `/u/${encodeURIComponent(notification.actor.username)}`;
  const targetUrl =
    notification.type === "follow"
      ? actorUrl
      : notification.post
        ? `/post/${encodeURIComponent(notification.post.id)}`
        : null;
  const content = (
    <>
      <div className="flex items-center gap-2">
        <DefaultAvatar
          src={notification.actor.avatarUrl}
          name={notification.actor.displayName}
          className="size-9"
        />
        <p className="min-w-0">
          <strong className="font-bold">{notification.actor.displayName}</strong>{" "}
          <span className="text-muted">{action}</span>
        </p>
        {!notification.isRead && (
          <span
            aria-label="Unread"
            className="ml-auto size-2 shrink-0 rounded-full bg-brand"
          />
        )}
      </div>
      {notification.type !== "follow" &&
        (notification.post ? (
          <p className="mt-2 line-clamp-2 whitespace-pre-wrap break-words text-sm text-muted [overflow-wrap:anywhere]">
            {notification.post.content || "Image post"}
          </p>
        ) : (
          <p className="mt-2 text-sm text-muted">This post is no longer available.</p>
        ))}
      <time
        dateTime={notification.createdAt}
        className="mt-2 block text-xs text-muted"
      >
        {formatPostAge(notification.createdAt)}
      </time>
    </>
  );

  /**
   * Waits for the read mutation before navigating, while still navigating on failure.
   */
  function openNotification(event: MouseEvent<HTMLAnchorElement>) {
    if (notification.isRead) return;
    event.preventDefault();
    if (isMarkingRead) return;
    void onMarkRead(notification.id)
      .catch(() => undefined)
      .then(() => {
        if (targetUrl) router.push(targetUrl);
      });
  }

  return (
    <article
      className={`flex gap-3 border-b border-line p-4 ${
        notification.isRead ? "" : "bg-brand/5"
      }`}
    >
      <Icon
        aria-hidden="true"
        className={`mt-1 size-6 shrink-0 ${color} ${
          notification.type === "like" ? "fill-current" : ""
        }`}
      />
      <div className="min-w-0 flex-1">
        {targetUrl ? (
          <Link
            href={targetUrl}
            onClick={openNotification}
            className="block rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand"
          >
            {content}
          </Link>
        ) : (
          <div>{content}</div>
        )}
        {!notification.isRead && (
          <button
            type="button"
            disabled={isMarkingRead}
            onClick={() => void onMarkRead(notification.id).catch(() => undefined)}
            aria-label={`Mark ${notification.actor.displayName}'s notification as read`}
            className="mt-2 rounded-full px-3 py-1 text-xs font-semibold text-brand hover:bg-surface disabled:opacity-50"
          >
            {isMarkingRead ? "Marking read…" : "Mark as read"}
          </button>
        )}
      </div>
    </article>
  );
}
