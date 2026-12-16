"use client";

// Displays a circular remote avatar with a consistent accessible local fallback.
import { UserRound } from "lucide-react";
import { useState } from "react";

/**
 * Renders the stored image at the requested size and switches to a silhouette on error.
 */
export default function DefaultAvatar({
  src,
  name,
  className = "size-10",
}: {
  src: string | null;
  name: string;
  className?: string;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(src) && src !== failedSrc;

  return (
    <span
      role="img"
      aria-label={`${name} profile avatar`}
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface text-muted ${className}`}
    >
      {showImage ? (
        <img
          src={src ?? undefined}
          alt=""
          className="size-full object-cover"
          onError={() => setFailedSrc(src)}
        />
      ) : (
        <UserRound aria-hidden="true" className="size-1/2" />
      )}
    </span>
  );
}
