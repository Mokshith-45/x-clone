// Marks unread notifications for only the authenticated recipient as read.
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSameOriginMutation } from "@/lib/request-security";

/**
 * Returns exactly the rows changed so concurrent incoming notifications stay unread.
 */
export async function PATCH(request: NextRequest) {
  if (!isSameOriginMutation(request)) {
    return NextResponse.json(
      { error: "Request origin is not allowed." },
      { status: 403, headers: { "Cache-Control": "private, no-store" } },
    );
  }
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

  const { data, error } = await supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("recipient_id", user.id)
    .eq("is_read", false)
    .select("id");
  if (error) {
    console.error("Mark-all-read update failed.", {
      code: error.code,
      message: error.message,
    });
    return NextResponse.json(
      { error: "Unable to mark notifications as read." },
      { status: 500, headers: { "Cache-Control": "private, no-store" } },
    );
  }

  return NextResponse.json(
    { changedIds: data.map((notification) => notification.id) },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
