"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";
import { getSupabaseConfig } from "./config";

let browserClient: SupabaseClient<Database> | undefined;

// Returns the shared browser client, which stores auth sessions in cookies.
export function createClient(): SupabaseClient<Database> {
  if (!browserClient) {
    const { url, key } = getSupabaseConfig();
    browserClient = createBrowserClient<Database>(url, key);
  }

  return browserClient;
}
