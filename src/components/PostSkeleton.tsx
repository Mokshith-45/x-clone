// Displays a lightweight timeline placeholder while a post page is loading.
/**
 * Renders one accessible skeleton shaped like a timeline post.
 */
export default function PostSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex animate-pulse gap-3 border-b border-line p-4"
    >
      <span className="size-10 shrink-0 rounded-full bg-surface" />
      <span className="flex-1 space-y-3">
        <span className="block h-4 w-2/3 rounded bg-surface" />
        <span className="block h-4 w-full rounded bg-surface" />
        <span className="block h-4 w-4/5 rounded bg-surface" />
      </span>
    </div>
  );
}
