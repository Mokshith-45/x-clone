import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Verifies Supabase's email token hash and sends confirmed users to sign-in.
export async function GET(request: NextRequest) {
  const tokenHash = request.nextUrl.searchParams.get("token_hash");
  const type = request.nextUrl.searchParams.get("type");
  const loginUrl = new URL("/login?error=confirmation", request.url);

  if (!tokenHash || type !== "email") {
    return NextResponse.redirect(loginUrl);
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.verifyOtp({
    token_hash: tokenHash,
    type: "email",
  });

  if (error || !data.user) return NextResponse.redirect(loginUrl);

  let sessionActive = false;
  try {
    const { error: signOutError } = await supabase.auth.signOut();
    sessionActive =
      Boolean(signOutError) &&
      signOutError?.name !== "AuthSessionMissingError";
  } catch {
    sessionActive = true;
  }

  const confirmedUrl = new URL("/auth/confirmed", request.url);
  if (sessionActive) {
    console.warn("The email was confirmed, but the confirmation session could not be cleared.");
    confirmedUrl.searchParams.set("session", "active");
  }

  return NextResponse.redirect(confirmedUrl);
}
