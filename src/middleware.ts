import { type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

/**
 * Refreshes the Supabase session and guards authenticated application routes.
 */
export async function middleware(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  matcher: [
    "/home/:path*",
    "/notifications/:path*",
    "/people/:path*",
    "/u/:path*",
    "/post/:path*",
    "/login",
  ],
};
