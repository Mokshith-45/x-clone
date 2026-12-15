"use client";

import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/contexts/auth-context";
import { createClient } from "@/lib/supabase/client";
import type { ProfileRow } from "@/types/database.types";

const profileColumns =
  "id, username, display_name, bio, avatar_url, avatar_public_id, created_at, updated_at";

// Fetches the authenticated user's profile under an ID-scoped cache key.
export function useCurrentProfile() {
  const { user, status } = useAuth();

  return useQuery({
    queryKey: ["profile", user?.id],
    enabled: status === "authenticated" && Boolean(user),
    queryFn: async (): Promise<ProfileRow | null> => {
      if (!user) throw new Error("A signed-in user is required to load a profile.");

      const { data, error } = await createClient()
        .from("profiles")
        .select(profileColumns)
        .eq("id", user.id)
        .maybeSingle();

      if (error) throw error;
      return data;
    },
  });
}

// Fetches a public profile by username without sharing cache across users.
export function useProfileByUsername(username: string) {
  const { user, status } = useAuth();

  return useQuery({
    queryKey: ["profile", user?.id, "username", username],
    enabled: status === "authenticated" && Boolean(user) && Boolean(username),
    queryFn: async (): Promise<ProfileRow | null> => {
      if (!user) throw new Error("A signed-in user is required to load a profile.");

      const { data, error } = await createClient()
        .from("profiles")
        .select(profileColumns)
        .eq("username", username)
        .maybeSingle();

      if (error) throw error;
      return data;
    },
  });
}
