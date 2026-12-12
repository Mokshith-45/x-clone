import { Heart, MessageCircle, UserPlus } from "lucide-react";
import Link from "next/link";
import { users } from "@/data/mock";
import type { Notice } from "@/types";
const kinds = {
  follow: [UserPlus, "followed you"],
  like: [Heart, "liked your post"],
  reply: [MessageCircle, "replied to your post"],
} as const;
export default function NotificationItem({ notice }: { notice: Notice }) {
  const u = users.find((x) => x.id === notice.actorId) ?? users[0];
  const [Icon, label] = kinds[notice.kind];
  return (
    <Link
      href={notice.postId ? `/post/${notice.postId}` : `/u/${u.handle}`}
      className="flex gap-3 border-b border-line p-4 hover:bg-surface"
    >
      <Icon className="size-6 text-brand" />
      <div>
        <img src={u.avatar} alt="" className="mb-2 size-8 rounded-full" />
        <b>{u.name}</b> <span className="text-muted">@{u.handle}</span> {label}{" "}
        <span className="text-muted">{notice.time}</span>
      </div>
    </Link>
  );
}
