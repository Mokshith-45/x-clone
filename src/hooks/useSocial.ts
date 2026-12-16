"use client";

// Provides user-scoped discovery, relationship, count, and pagination queries.
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useAuth } from "@/contexts/auth-context";
import { createClient } from "@/lib/supabase/client";
import { publicProfileColumns } from "@/lib/profile-schema";
import type { PublicProfileRow } from "@/types/database.types";

const pageSize = 20;
const suggestionScanSize = 100;

export type AccountSummary = Pick<
  PublicProfileRow,
  "id" | "username" | "display_name" | "bio" | "avatar_url" | "created_at"
> & { isFollowing: boolean };

export type ProfileCounts = { followers: number; following: number };
type PeoplePage = { accounts: AccountSummary[]; nextOffset: number | null };
type Direction = "followers" | "following";

export const socialKeys = {
  root: (viewerId: string) => ["people", viewerId] as const,
  suggestions: (viewerId: string) => ["people", viewerId, "suggestions"] as const,
  directory: (viewerId: string) => ["people", viewerId, "directory"] as const,
  related: (viewerId: string, profileId: string, direction: Direction) =>
    ["people", viewerId, direction, profileId] as const,
  status: (viewerId: string, targetId: string) =>
    ["follow-status", viewerId, targetId] as const,
  counts: (viewerId: string, profileId: string) =>
    ["follow-counts", viewerId, profileId] as const,
};

/**
 * Resolves relationship state for a page of accounts in one batched query.
 */
async function addRelationshipState(
  accounts: PublicProfileRow[],
  viewerId: string,
): Promise<AccountSummary[]> {
  if (!accounts.length) return [];
  const ids = accounts.map((account) => account.id);
  const { data, error } = await createClient()
    .from("follows")
    .select("following_id")
    .eq("follower_id", viewerId)
    .in("following_id", ids);
  if (error) throw error;

  const followedIds = new Set(data.map((row) => row.following_id));
  return accounts.map((account) => ({
    id: account.id,
    username: account.username,
    display_name: account.display_name,
    bio: account.bio,
    avatar_url: account.avatar_url,
    created_at: account.created_at,
    isFollowing: followedIds.has(account.id),
  }));
}

async function fetchDirectoryPage(
  viewerId: string,
  offset: number,
): Promise<PeoplePage> {
  const { data, error } = await createClient()
    .from("profiles")
    .select(publicProfileColumns)
    .neq("id", viewerId)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(offset, offset + pageSize - 1);
  if (error) throw error;

  const accounts = await addRelationshipState(data, viewerId);
  return {
    accounts,
    nextOffset: data.length === pageSize ? offset + pageSize : null,
  };
}

/**
 * Scans newest-first account pages and returns only accounts not followed yet.
 */
async function fetchSuggestions(viewerId: string): Promise<AccountSummary[]> {
  const suggestions: AccountSummary[] = [];
  for (let offset = 0; ; offset += suggestionScanSize) {
    const { data, error } = await createClient()
      .from("profiles")
      .select(publicProfileColumns)
      .neq("id", viewerId)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range(offset, offset + suggestionScanSize - 1);
    if (error) throw error;

    const page = await addRelationshipState(data, viewerId);
    suggestions.push(...page.filter((account) => !account.isFollowing));
    if (suggestions.length >= 6) return suggestions.slice(0, 6);
    if (data.length < suggestionScanSize) return suggestions;
  }
}

/**
 * Maps follow rows to account IDs in the selected followers/following direction.
 */
async function fetchRelatedPage(
  viewerId: string,
  profileId: string,
  direction: Direction,
  offset: number,
): Promise<PeoplePage> {
  const relationColumn = direction === "followers" ? "following_id" : "follower_id";
  const { data: relationships, error } = await createClient()
    .from("follows")
    .select("id, follower_id, following_id, created_at")
    .eq(relationColumn, profileId)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(offset, offset + pageSize - 1);
  if (error) throw error;

  const orderedIds = relationships.map((row) =>
    direction === "followers" ? row.follower_id : row.following_id,
  );
  if (!orderedIds.length) return { accounts: [], nextOffset: null };

  const { data: profiles, error: profileError } = await createClient()
    .from("profiles")
    .select(publicProfileColumns)
    .in("id", orderedIds);
  if (profileError) throw profileError;

  const byId = new Map(profiles.map((profile) => [profile.id, profile]));
  const orderedProfiles = orderedIds.flatMap((id) => {
    const profile = byId.get(id);
    return profile ? [profile] : [];
  });
  return {
    accounts: await addRelationshipState(orderedProfiles, viewerId),
    nextOffset: relationships.length === pageSize ? offset + pageSize : null,
  };
}

/**
 * Parses follow mutation responses without trusting an unchecked JSON shape.
 */
async function parseFollowResponse(response: Response): Promise<{ following: boolean }> {
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new Error("The server returned an invalid response.");
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw new Error("The server returned an invalid response.");
  }
  if ("error" in body && typeof body.error === "string") {
    throw new Error(body.error);
  }
  if (
    !response.ok ||
    !("following" in body) ||
    typeof body.following !== "boolean"
  ) {
    throw new Error("The request could not be completed.");
  }
  return { following: body.following };
}

/**
 * Loads newest accounts that the current viewer does not already follow.
 */
export function usePeopleSuggestions() {
  const { user, status } = useAuth();
  return useQuery({
    queryKey: user ? socialKeys.suggestions(user.id) : ["people", "signed-out", "suggestions"],
    enabled: status === "authenticated" && Boolean(user),
    staleTime: 30_000,
    queryFn: async (): Promise<AccountSummary[]> => {
      if (!user) throw new Error("A signed-in user is required.");
      return fetchSuggestions(user.id);
    },
  });
}

/**
 * Retrieves a stable, paginated account directory with batched follow states.
 */
export function useAccountDirectory() {
  const { user, status } = useAuth();
  return useInfiniteQuery({
    queryKey: user ? socialKeys.directory(user.id) : ["people", "signed-out", "directory"],
    enabled: status === "authenticated" && Boolean(user),
    initialPageParam: 0,
    staleTime: 30_000,
    queryFn: ({ pageParam }): Promise<PeoplePage> => {
      if (!user) throw new Error("A signed-in user is required.");
      return fetchDirectoryPage(user.id, pageParam);
    },
    getNextPageParam: (lastPage) => lastPage.nextOffset ?? undefined,
  });
}

/**
 * Retrieves the viewed profile's paginated followers or following accounts.
 */
export function useRelatedPeople(
  profileId: string | undefined,
  direction: Direction,
) {
  const { user, status } = useAuth();
  return useInfiniteQuery({
    queryKey:
      user && profileId
        ? socialKeys.related(user.id, profileId, direction)
        : ["people", "signed-out", direction, profileId],
    enabled: status === "authenticated" && Boolean(user) && Boolean(profileId),
    initialPageParam: 0,
    staleTime: 30_000,
    queryFn: ({ pageParam }): Promise<PeoplePage> => {
      if (!user || !profileId) throw new Error("A profile is required.");
      return fetchRelatedPage(user.id, profileId, direction, pageParam);
    },
    getNextPageParam: (lastPage) => lastPage.nextOffset ?? undefined,
  });
}

/**
 * Loads exact follower/following counts without transferring relationship rows.
 */
export function useProfileCounts(profileId: string | undefined) {
  const { user, status } = useAuth();
  return useQuery({
    queryKey:
      user && profileId
        ? socialKeys.counts(user.id, profileId)
        : ["follow-counts", "signed-out", profileId],
    enabled: status === "authenticated" && Boolean(user) && Boolean(profileId),
    staleTime: 30_000,
    queryFn: async (): Promise<ProfileCounts> => {
      if (!user || !profileId) throw new Error("A profile is required.");
      const client = createClient();
      const [followers, following] = await Promise.all([
        client
          .from("follows")
          .select("id", { count: "exact", head: true })
          .eq("following_id", profileId),
        client
          .from("follows")
          .select("id", { count: "exact", head: true })
          .eq("follower_id", profileId),
      ]);
      if (followers.error) throw followers.error;
      if (following.error) throw following.error;
      if (followers.count === null || following.count === null) {
        throw new Error("The database did not return profile counts.");
      }
      return {
        followers: followers.count,
        following: following.count,
      };
    },
  });
}

/**
 * Caches one follow state per viewer/target pair for profile and list buttons.
 */
export function useFollowStatus(
  targetId: string | undefined,
  initialFollowing?: boolean,
) {
  const { user, status } = useAuth();
  return useQuery({
    queryKey:
      user && targetId
        ? socialKeys.status(user.id, targetId)
        : ["follow-status", "signed-out", targetId],
    enabled: status === "authenticated" && Boolean(user) && Boolean(targetId),
    initialData: initialFollowing,
    staleTime: 30_000,
    queryFn: async () => {
      if (!user || !targetId) throw new Error("A profile is required.");
      const { data, error } = await createClient()
        .from("follows")
        .select("id")
        .eq("follower_id", user.id)
        .eq("following_id", targetId)
        .maybeSingle();
      if (error) throw error;
      return Boolean(data);
    },
  });
}

/**
 * Applies optimistic relationship/count changes and rolls back on API failure.
 */
export function useFollowAction(targetId: string, currentFollowing: boolean) {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (following: boolean) => {
      const response = following
        ? await fetch("/api/follows", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ followingId: targetId }),
          })
        : await fetch(`/api/follows/${encodeURIComponent(targetId)}`, {
            method: "DELETE",
          });
      return parseFollowResponse(response);
    },
    onMutate: async (following) => {
      if (!user) throw new Error("A signed-in user is required.");
      const statusKey = socialKeys.status(user.id, targetId);
      const targetCountsKey = socialKeys.counts(user.id, targetId);
      const viewerCountsKey = socialKeys.counts(user.id, user.id);
      await Promise.all([
        queryClient.cancelQueries({ queryKey: statusKey }),
        queryClient.cancelQueries({ queryKey: targetCountsKey }),
        queryClient.cancelQueries({ queryKey: viewerCountsKey }),
      ]);

      const previousStatus = queryClient.getQueryData<boolean>(statusKey);
      const previousTargetCounts = queryClient.getQueryData<ProfileCounts>(targetCountsKey);
      const previousViewerCounts = queryClient.getQueryData<ProfileCounts>(viewerCountsKey);
      const delta = following === currentFollowing ? 0 : following ? 1 : -1;

      queryClient.setQueryData(statusKey, following);
      queryClient.setQueryData<ProfileCounts>(targetCountsKey, (counts) =>
        counts
          ? { ...counts, followers: Math.max(0, counts.followers + delta) }
          : counts,
      );
      queryClient.setQueryData<ProfileCounts>(viewerCountsKey, (counts) =>
        counts
          ? { ...counts, following: Math.max(0, counts.following + delta) }
          : counts,
      );

      return {
        statusKey,
        targetCountsKey,
        viewerCountsKey,
        previousStatus,
        previousTargetCounts,
        previousViewerCounts,
      };
    },
    onError: (_error, _following, context) => {
      if (!context) return;
      if (context.previousStatus === undefined) {
        queryClient.removeQueries({ queryKey: context.statusKey, exact: true });
      } else {
        queryClient.setQueryData(context.statusKey, context.previousStatus);
      }
      if (context.previousTargetCounts) {
        queryClient.setQueryData(context.targetCountsKey, context.previousTargetCounts);
      }
      if (context.previousViewerCounts) {
        queryClient.setQueryData(context.viewerCountsKey, context.previousViewerCounts);
      }
    },
    onSettled: async () => {
      if (!user) return;
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: socialKeys.status(user.id, targetId) }),
        queryClient.invalidateQueries({ queryKey: socialKeys.counts(user.id, targetId) }),
        queryClient.invalidateQueries({ queryKey: socialKeys.counts(user.id, user.id) }),
        queryClient.invalidateQueries({ queryKey: socialKeys.root(user.id) }),
        queryClient.invalidateQueries({ queryKey: ["feed", "following", user.id] }),
      ]);
    },
  });
}
