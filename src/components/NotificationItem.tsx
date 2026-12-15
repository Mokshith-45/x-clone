import { Heart, MessageCircle, UserPlus } from "lucide-react";
import Link from "next/link";
import DefaultAvatar from "@/components/DefaultAvatar";
import type { Notice, User } from "@/types";
const kinds = {
  follow: [UserPlus, "followed you"],
  like: [Heart, "liked your post"],
  reply: [MessageCircle, "replied to your post"],
} as const;
// Renders a notification and links to the related post or actor profile.
export default function NotificationItem({
  notice,
  actor,
}: {
  notice: Notice;
  actor: User;
}) {
  const [Icon, label] = kinds[notice.kind];
  return (
    <Link
      href={notice.postId ? `/post/${notice.postId}` : `/u/${actor.handle}`}
      className="flex gap-3 border-b border-line p-4 hover:bg-surface"
    >
      <Icon className="size-6 text-brand" />
      <div>
        <DefaultAvatar
          src={actor.avatar}
          name={actor.name}
          className="mb-2 size-8"
        />
        <b>{actor.name}</b>{" "}
        <span className="text-muted">@{actor.handle}</span> {label}{" "}
        <span className="text-muted">{notice.time}</span>
      </div>
    </Link>
  );
}
