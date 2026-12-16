// Formats database timestamps consistently for compact post cards and details.
/**
 * Converts a server timestamp into a compact, stable relative label.
 */
export function formatPostAge(timestamp: string, now = Date.now()): string {
  const createdAt = new Date(timestamp).getTime();
  if (!Number.isFinite(createdAt)) return "";
  const minutes = Math.max(0, Math.floor((now - createdAt) / 60_000));
  if (minutes === 0) return "Just now";
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
  }).format(createdAt);
}
