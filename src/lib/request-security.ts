// Provides small request guards shared by authenticated mutation handlers.
import type { NextRequest } from "next/server";

/**
 * Rejects cross-origin browser mutations and requests without an origin signal.
 */
export function isSameOriginMutation(request: NextRequest): boolean {
  if (request.headers.get("sec-fetch-site") === "cross-site") return false;

  const origin = request.headers.get("origin");
  const referer = request.headers.get("referer");
  const source = origin ?? referer;
  if (!source) return false;

  try {
    return new URL(source).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}
