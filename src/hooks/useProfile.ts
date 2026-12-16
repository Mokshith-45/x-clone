"use client";

// Exposes authenticated profile queries and mutations with coordinated cache updates.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/auth-context";
import {
  profileEditSchema,
  publicProfileColumns,
  publicProfileRowSchema,
  type ProfileEditInput,
} from "@/lib/profile-schema";
import { createClient } from "@/lib/supabase/client";
import type { PublicProfileRow } from "@/types/database.types";

export const profileKeys = {
  root: (viewerId: string) => ["profile", viewerId] as const,
  current: (viewerId: string) => ["profile", viewerId] as const,
  username: (viewerId: string, username: string) =>
    ["profile", viewerId, "username", username] as const,
};

export type AvatarMutationResult = {
  profile: PublicProfileRow;
  warning: string | null;
};

/**
 * Parses the project's JSON error envelope and rejects malformed responses.
 */
async function readApiObject(response: Response): Promise<object> {
  let value: unknown;
  try {
    value = await response.json();
  } catch {
    throw new Error("The server returned an invalid response.");
  }
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error("The server returned an invalid response.");
  }
  if ("error" in value && typeof value.error === "string") {
    throw new Error(value.error);
  }
  if (!response.ok) throw new Error("The request could not be completed.");
  return value;
}

/**
 * Validates the public profile shape returned by a successful profile mutation.
 */
async function readProfile(response: Response): Promise<PublicProfileRow> {
  const body = await readApiObject(response);
  const parsed = publicProfileRowSchema.safeParse(
    "profile" in body ? body.profile : undefined,
  );
  if (!parsed.success) throw new Error("The server returned an invalid profile.");
  return parsed.data;
}

/**
 * Parses avatar results while keeping Cloudinary public IDs server-side.
 */
async function readAvatarResponse(response: Response): Promise<AvatarMutationResult> {
  const body = await readApiObject(response);
  const parsed = publicProfileRowSchema.safeParse(
    "profile" in body ? body.profile : undefined,
  );
  if (!parsed.success) throw new Error("The server returned an invalid profile.");
  const warning = "warning" in body ? body.warning : undefined;
  return {
    profile: parsed.data,
    warning: typeof warning === "string" ? warning : null,
  };
}

/**
 * Synchronizes public profile data across UUID and username-scoped query caches.
 */
function updateProfileCache(
  queryClient: ReturnType<typeof useQueryClient>,
  viewerId: string,
  profile: PublicProfileRow,
) {
  queryClient.setQueriesData<PublicProfileRow | null>(
    { queryKey: profileKeys.root(viewerId) },
    (previous) => (previous?.id === profile.id ? profile : previous),
  );
  queryClient.setQueryData(profileKeys.current(viewerId), profile);
  queryClient.setQueryData(
    profileKeys.username(viewerId, profile.username.toLowerCase()),
    profile,
  );
}

/**
 * Fetches the signed-in user's profile using a UUID-scoped cache key.
 */
export function useCurrentProfile() {
  const { user, status } = useAuth();

  return useQuery({
    queryKey: user ? profileKeys.current(user.id) : ["profile", "signed-out"],
    enabled: status === "authenticated" && Boolean(user),
    staleTime: 30_000,
    queryFn: async (): Promise<PublicProfileRow | null> => {
      if (!user) throw new Error("A signed-in user is required to load a profile.");

      const { data, error } = await createClient()
        .from("profiles")
        .select(publicProfileColumns)
        .eq("id", user.id)
        .maybeSingle();

      if (error) throw error;
      return data;
    },
  });
}

/**
 * Fetches a profile by its normalized username, scoped to the current viewer.
 */
export function useProfileByUsername(username: string) {
  const { user, status } = useAuth();
  const normalizedUsername = username.toLowerCase();

  return useQuery({
    queryKey: user
      ? profileKeys.username(user.id, normalizedUsername)
      : ["profile", "signed-out", "username", normalizedUsername],
    enabled: status === "authenticated" && Boolean(user) && Boolean(username),
    staleTime: 30_000,
    queryFn: async (): Promise<PublicProfileRow | null> => {
      if (!user) throw new Error("A signed-in user is required to load a profile.");

      const { data, error } = await createClient()
        .from("profiles")
        .select(publicProfileColumns)
        .eq("username", normalizedUsername)
        .maybeSingle();

      if (error) throw error;
      return data;
    },
  });
}

/**
 * Saves validated text fields and refreshes current and username-keyed caches.
 */
export function useUpdateProfile() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: ProfileEditInput) => {
      const validation = profileEditSchema.safeParse(input);
      if (!validation.success) throw new Error("Please correct the profile fields.");
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(validation.data),
      });
      return readProfile(response);
    },
    onSuccess: async (profile) => {
      if (!user) return;
      updateProfileCache(queryClient, user.id, profile);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: profileKeys.root(user.id) }),
        queryClient.invalidateQueries({ queryKey: ["people", user.id] }),
      ]);
    },
  });
}

/**
 * Uploads a selected avatar and synchronizes every cached representation.
 */
export function useUploadAvatar() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.set("file", file);
      return readAvatarResponse(
        await fetch("/api/profile/avatar", { method: "POST", body: formData }),
      );
    },
    onSuccess: async ({ profile }) => {
      if (!user) return;
      updateProfileCache(queryClient, user.id, profile);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: profileKeys.root(user.id) }),
        queryClient.invalidateQueries({ queryKey: ["people", user.id] }),
      ]);
    },
  });
}

/**
 * Removes the stored avatar and refreshes cached profile identity components.
 */
export function useRemoveAvatar() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () =>
      readAvatarResponse(await fetch("/api/profile/avatar", { method: "DELETE" })),
    onSuccess: async ({ profile }) => {
      if (!user) return;
      updateProfileCache(queryClient, user.id, profile);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: profileKeys.root(user.id) }),
        queryClient.invalidateQueries({ queryKey: ["people", user.id] }),
      ]);
    },
  });
}
