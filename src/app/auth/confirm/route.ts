import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Verifies Supabase's email token hash and establishes the cookie session.
export async function GET(request: NextRequest) {
  const tokenHash = request.nextUrl.searchParams.get("token_hash");
  const type = request.nextUrl.searchParams.get("type");
  const loginUrl = new URL("/login?error=confirmation", request.url);

  if (!tokenHash || type !== "email") {
    return NextResponse.redirect(loginUrl);
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({
    token_hash: tokenHash,
    type: "email",
  });

  if (error) return NextResponse.redirect(loginUrl);

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) return NextResponse.redirect(loginUrl);
  return NextResponse.redirect(new URL("/home", request.url));
}
