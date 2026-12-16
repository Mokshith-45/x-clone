// Removes only the authenticated user's relationship with the requested account.
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSameOriginMutation } from "@/lib/request-security";
import { z } from "zod";

const followingIdSchema = z.string().uuid();

/**
 * Deletes a follow row scoped to both the verified follower and requested target.
 */
export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ followingId: string }> },
) {
  if (!isSameOriginMutation(request)) {
    return NextResponse.json({ error: "Request origin is not allowed." }, { status: 403 });
  }
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Authentication is required." }, { status: 401 });
  }

  const { followingId } = await context.params;
  if (!followingIdSchema.safeParse(followingId).success) {
    return NextResponse.json({ error: "A valid target account is required." }, { status: 400 });
  }
  if (followingId === user.id) {
    return NextResponse.json({ error: "You cannot unfollow your own account." }, { status: 400 });
  }

  const { error } = await supabase
    .from("follows")
    .delete()
    .eq("follower_id", user.id)
    .eq("following_id", followingId);
  if (error) {
    return NextResponse.json({ error: "Unable to unfollow this account." }, { status: 500 });
  }

  return NextResponse.json({ following: false });
}
