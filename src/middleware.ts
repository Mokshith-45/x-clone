import { type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

// Runs Supabase session refresh and authentication checks on app routes.
export async function middleware(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  matcher: ["/home/:path*", "/notifications/:path*", "/u/:path*", "/post/:path*", "/login"],
};
