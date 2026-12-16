// Handles authenticated text-only profile edits without accepting ownership IDs.
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSameOriginMutation } from "@/lib/request-security";
import {
  profileEditSchema,
  publicProfileColumns,
} from "@/lib/profile-schema";

/**
 * Validates and updates only the signed-in user's editable profile fields.
 */
export async function PATCH(request: NextRequest) {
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

  const parsed = profileEditSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please correct the profile fields and try again.", issues: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const usernamePattern = parsed.data.username.replace(/[\\%_]/g, "\\$&");
  const { data: conflict, error: conflictError } = await supabase
    .from("profiles")
    .select("id")
    .ilike("username", usernamePattern)
    .neq("id", user.id)
    .maybeSingle();

  if (conflictError) {
    return NextResponse.json({ error: "Unable to check username availability." }, { status: 500 });
  }
  if (conflict) {
    return NextResponse.json({ error: "That username is already taken." }, { status: 409 });
  }

  const { data: profile, error } = await supabase
    .from("profiles")
    .update({
      display_name: parsed.data.display_name,
      username: parsed.data.username,
      bio: parsed.data.bio,
    })
    .eq("id", user.id)
    .select(publicProfileColumns)
    .maybeSingle();

  if (error?.code === "23505") {
    return NextResponse.json({ error: "That username is already taken." }, { status: 409 });
  }
  if (error) {
    return NextResponse.json({ error: "Unable to save your profile. Please try again." }, { status: 500 });
  }
  if (!profile) {
    return NextResponse.json({ error: "Your profile could not be found." }, { status: 404 });
  }

  return NextResponse.json({ profile });
}
