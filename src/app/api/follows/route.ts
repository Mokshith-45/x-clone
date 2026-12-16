// Creates authenticated follow rows and relies on the existing notification trigger.
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { followRequestSchema } from "@/lib/profile-schema";
import { isSameOriginMutation } from "@/lib/request-security";

/**
 * Inserts one follow relationship for the verified user; duplicate requests are safe.
 */
export async function POST(request: NextRequest) {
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

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  const parsed = followRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "A valid target account is required." }, { status: 400 });
  }
  if (parsed.data.followingId === user.id) {
    return NextResponse.json({ error: "You cannot follow your own account." }, { status: 400 });
  }

  const { data: target, error: targetError } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", parsed.data.followingId)
    .maybeSingle();
  if (targetError) {
    return NextResponse.json({ error: "Unable to verify that account." }, { status: 500 });
  }
  if (!target) {
    return NextResponse.json({ error: "That account could not be found." }, { status: 404 });
  }

  const { error } = await supabase.from("follows").insert({
    follower_id: user.id,
    following_id: parsed.data.followingId,
  });
  if (error && error.code !== "23505") {
    return NextResponse.json({ error: "Unable to follow this account." }, { status: 500 });
  }

  return NextResponse.json({ following: true, created: !error });
}
