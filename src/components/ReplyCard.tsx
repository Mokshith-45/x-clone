"use client";

// Renders one flat reply with profile navigation and owner-only deletion.
import { useRef } from "react";
import { MoreHorizontal, Trash2 } from "lucide-react";
import Link from "next/link";
import DefaultAvatar from "@/components/DefaultAvatar";
import { useConfirmation } from "@/contexts/confirmation-context";
import { formatPostAge } from "@/lib/format-post-time";
import type { ReplyWithAuthor } from "@/lib/replies/contracts";

/**
 * Displays safe reply text and delegates deletion through shared confirmation.
 */
export default function ReplyCard({
  reply,
  onDelete,
  isDeleting = false,
}: {
  reply: ReplyWithAuthor;
  onDelete?: () => Promise<void>;
  isDeleting?: boolean;
}) {
  const menuRef = useRef<HTMLDetailsElement>(null);
  const { confirm } = useConfirmation();
  const profileUrl = `/u/${encodeURIComponent(reply.author.username)}`;

  /**
   * Waits for confirmed deletion; failures remain visible in the shared dialog.
   */
  async function confirmDelete() {
    if (!onDelete || isDeleting) return;
    await confirm({
      title: "Delete reply?",
      description:
        "This can't be undone and your reply will be removed from the conversation.",
      confirmLabel: "Delete",
      cancelLabel: "Cancel",
      variant: "destructive",
      onConfirm: onDelete,
    });
  }

  const fullTimestamp = new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(reply.created_at));

  return (
    <article className="flex gap-3 border-b border-line p-4">
      <Link
        href={profileUrl}
        aria-label={`View ${reply.author.display_name}'s profile`}
        className="shrink-0"
      >
        <DefaultAvatar
          src={reply.author.avatar_url}
          name={reply.author.display_name}
          className="size-10"
        />
      </Link>
      <div className="min-w-0 flex-1">
        <header className="flex min-w-0 items-center gap-1">
          <Link href={profileUrl} className="truncate font-bold hover:underline">
            {reply.author.display_name}
          </Link>
          <Link
            href={profileUrl}
            className="hidden truncate text-sm text-muted hover:underline sm:inline"
          >
            @{reply.author.username}
          </Link>
          <span aria-hidden="true" className="text-muted">·</span>
          <time
            dateTime={reply.created_at}
            title={fullTimestamp}
            className="shrink-0 text-sm text-muted"
          >
            {formatPostAge(reply.created_at)}
          </time>
          {reply.isOwner && onDelete && (
            <details ref={menuRef} className="relative ml-auto">
              <summary
                aria-label="Reply actions"
                className="list-none cursor-pointer rounded-full p-2 text-muted hover:bg-surface [&::-webkit-details-marker]:hidden"
              >
                <MoreHorizontal aria-hidden="true" size={18} />
              </summary>
              <div className="absolute right-0 top-full z-10 min-w-40 rounded-xl border border-line bg-bg p-1 shadow-xl">
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => {
                    if (menuRef.current) menuRef.current.open = false;
                    void confirmDelete();
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold text-red-500 hover:bg-surface disabled:opacity-50"
                >
                  <Trash2 aria-hidden="true" size={16} />
                  Delete reply
                </button>
              </div>
            </details>
          )}
        </header>
        <p className="mt-1 whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
          {reply.content}
        </p>
      </div>
    </article>
  );
}
