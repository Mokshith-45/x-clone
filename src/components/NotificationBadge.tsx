// Displays a theme-aware unread badge with an accessible count label.

/**
 * Shows the unread total through 99 and a compact 99+ indicator above it.
 */
export default function NotificationBadge({
  count,
}: {
  count: number | undefined;
}) {
  if (!count || count < 0) return null;
  const label =
    count > 99
      ? "More than 99 unread notifications"
      : `${count} unread ${count === 1 ? "notification" : "notifications"}`;

  return (
    <span
      role="status"
      aria-label={label}
      className="absolute -right-2 -top-2 inline-flex min-h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold leading-none text-white"
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}
