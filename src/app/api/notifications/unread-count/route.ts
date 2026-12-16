// Returns an exact unread notification count for the authenticated recipient.
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * Counts unread rows in Postgres without transferring notification records.
 */
export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json(
      { error: "Authentication is required." },
      { status: 401, headers: { "Cache-Control": "private, no-store" } },
    );
  }

  const { count, error } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("recipient_id", user.id)
    .eq("is_read", false);
  if (error || count === null) {
    console.error("Unread notification count query failed.", {
      code: error?.code,
      message: error?.message,
    });
    return NextResponse.json(
      { error: "Unable to load the unread notification count." },
      { status: 500, headers: { "Cache-Control": "private, no-store" } },
    );
  }

  return NextResponse.json(
    { count },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
