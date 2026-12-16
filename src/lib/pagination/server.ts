// Encodes and validates server-only cursors before they enter database filters.
import "server-only";
import { cursorSchema, type Cursor } from "@/lib/pagination/contracts";

/**
 * Decodes a canonical base64url cursor and validates its timestamp and UUID.
 */
export function decodeCursor(value: string | null): Cursor | null {
  if (!value) return null;
  if (value.length > 512 || !/^[A-Za-z0-9_-]+$/.test(value)) {
    throw new Error("Invalid cursor.");
  }

  let decoded: unknown;
  try {
    const json = Buffer.from(value, "base64url").toString("utf8");
    if (Buffer.from(json, "utf8").toString("base64url") !== value) {
      throw new Error("Non-canonical cursor.");
    }
    decoded = JSON.parse(json);
  } catch {
    throw new Error("Invalid cursor.");
  }

  const parsed = cursorSchema.safeParse(decoded);
  if (!parsed.success) throw new Error("Invalid cursor.");
  return parsed.data;
}

/**
 * Encodes a stable database timestamp and UUID as a keyset cursor.
 */
export function encodeCursor(cursor: Cursor): string {
  return Buffer.from(JSON.stringify(cursor), "utf8").toString("base64url");
}
