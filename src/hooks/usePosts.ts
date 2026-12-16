"use client";

// Manages personalized post queries, publishing, deletion, and cache coordination.
import {
  useInfiniteQuery,
  useIsMutating,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
  type QueryClient,
  type QueryKey,
} from "@tanstack/react-query";
import { z } from "zod";
import { useAuth } from "@/contexts/auth-context";
import { useToast } from "@/contexts/toast-context";
import { parseApiResponse } from "@/lib/api-response";
import {
  POST_PAGE_SIZE,
  type PostPage,
  type PostWithAuthor,
} from "@/lib/posts/contracts";

export const postKeys = {
  feed: (viewerId: string) => ["feed", "following", viewerId] as const,
  profile: (viewerId: string, profileId: string) =>
    ["posts", "profile", viewerId, profileId] as const,
  detail: (viewerId: string, postId: string) =>
    ["posts", "detail", viewerId, postId] as const,
  count: (viewerId: string, profileId: string) =>
    ["posts", "count", viewerId, profileId] as const,
};

const postSchema = z.object({
  id: z.string().uuid(),
  user_id: z.string().uuid(),
  content: z.string(),
  image_url: z.string().nullable(),
  created_at: z.string().datetime({ offset: true }),
  engagement: z.object({
    likeCount: z.number().int().nonnegative(),
    replyCount: z.number().int().nonnegative(),
    isLikedByViewer: z.boolean(),
  }),
  author: z.object({
    id: z.string().uuid(),
    username: z.string(),
    display_name: z.string(),
    avatar_url: z.string().nullable(),
  }),
  isOwner: z.boolean(),
});

const pageSchema = z.object({
  posts: z.array(postSchema),
  nextCursor: z.string().nullable(),
  hasMore: z.boolean(),
  followingCount: z.number().int().nonnegative().optional(),
});

const likeResultSchema = z.object({
  postId: z.string().uuid(),
  isLiked: z.boolean(),
  likeCount: z.number().int().nonnegative(),
});

/**
 * Updates one post in every cached feed, profile timeline, and detail query.
 */
export function updatePostEngagementCaches(
  queryClient: QueryClient,
  viewerId: string,
  postId: string,
  update: (post: PostWithAuthor) => PostWithAuthor,
) {
  const updatePages = (
    cached: InfiniteData<PostPage, string | null> | undefined,
  ) =>
    cached
      ? {
          ...cached,
          pages: cached.pages.map((page) => ({
            ...page,
            posts: page.posts.map((post) =>
              post.id === postId ? update(post) : post,
            ),
          })),
        }
      : cached;

  queryClient.setQueriesData<InfiniteData<PostPage, string | null>>(
    { queryKey: postKeys.feed(viewerId) },
    updatePages,
  );
  queryClient.setQueriesData<InfiniteData<PostPage, string | null>>(
    { queryKey: ["posts", "profile", viewerId] },
    updatePages,
  );
  queryClient.setQueriesData<PostWithAuthor>(
    { queryKey: ["posts", "detail", viewerId] },
    (post) => (post?.id === postId ? update(post) : post),
  );
}

/**
 * Sets a post's liked state optimistically and rolls every cached view back on failure.
 */
export function useSetPostLike(postId: string) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { notify } = useToast();
  const mutationKey = ["post-like", user?.id ?? "signed-out", postId] as const;
  const activeMutations = useIsMutating({ mutationKey });

  const mutation = useMutation({
    mutationKey,
    scope: { id: mutationKey.join(":") },
    mutationFn: async (liked: boolean) => {
      if (!user) throw new Error("A signed-in user is required.");
      const response = await fetch(`/api/posts/${encodeURIComponent(postId)}/like`, {
        method: liked ? "PUT" : "DELETE",
      });
      const body = await parseApiResponse(response);
      const parsed = likeResultSchema.safeParse(body);
      if (!parsed.success) throw new Error("The server returned an invalid like result.");
      return parsed.data;
    },
    onMutate: async (liked) => {
      if (!user) throw new Error("A signed-in user is required.");
      const viewerId = user.id;
      const keys: QueryKey[] = [
        postKeys.feed(viewerId),
        ["posts", "profile", viewerId],
        ["posts", "detail", viewerId],
      ];
      await Promise.all(
        keys.map((queryKey) => queryClient.cancelQueries({ queryKey })),
      );
      const previous: Array<[QueryKey, unknown]> = keys.flatMap((queryKey) =>
        queryClient.getQueriesData({ queryKey }),
      );

      updatePostEngagementCaches(queryClient, viewerId, postId, (post) => {
        const wasLiked = post.engagement.isLikedByViewer;
        const delta = wasLiked === liked ? 0 : liked ? 1 : -1;
        return {
          ...post,
          engagement: {
            ...post.engagement,
            isLikedByViewer: liked,
            likeCount: Math.max(0, post.engagement.likeCount + delta),
          },
        };
      });
      return { previous, viewerId };
    },
    onError: async (error, _liked, context) => {
      context?.previous.forEach(([queryKey, data]) => {
        queryClient.setQueryData<unknown>(queryKey, data);
      });
      notify({
        message: error instanceof Error ? error.message : "Unable to update this like.",
        variant: "error",
      });
      if (context) {
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: postKeys.feed(context.viewerId) }),
          queryClient.invalidateQueries({
            queryKey: ["posts", "profile", context.viewerId],
          }),
          queryClient.invalidateQueries({
            queryKey: ["posts", "detail", context.viewerId, postId],
          }),
        ]);
      }
    },
    onSuccess: (result, _liked, context) => {
      const viewerId = context?.viewerId ?? user?.id;
      if (!viewerId) return;
      updatePostEngagementCaches(queryClient, viewerId, result.postId, (post) => ({
        ...post,
        engagement: {
          ...post.engagement,
          isLikedByViewer: result.isLiked,
          likeCount: result.likeCount,
        },
      }));
    },
  });

  return {
    setLiked: mutation.mutate,
    isPending: mutation.isPending || activeMutations > 0,
  };
}

/**
 * Parses a paginated post response and validates each author and cursor.
 */
async function parsePage(response: Response): Promise<PostPage> {
  const parsed = pageSchema.safeParse(await parseApiResponse(response));
  if (!parsed.success) throw new Error("The server returned an invalid post page.");
  return parsed.data;
}

/**
 * Fetches one cursor page for either the Following feed or a profile timeline.
 */
async function fetchPostPage(
  url: string,
  cursor: string | null,
): Promise<PostPage> {
  const params = new URLSearchParams({ limit: String(POST_PAGE_SIZE) });
  if (cursor) params.set("cursor", cursor);
  return parsePage(await fetch(`${url}?${params.toString()}`, { cache: "no-store" }));
}

/**
 * Loads only posts authored by accounts the viewer currently follows.
 */
export function useFollowingFeed() {
  const { user, status } = useAuth();
  return useInfiniteQuery({
    queryKey: user ? postKeys.feed(user.id) : ["feed", "following", "signed-out"],
    enabled: status === "authenticated" && Boolean(user),
    initialPageParam: null as string | null,
    staleTime: 15_000,
    refetchOnWindowFocus: true,
    queryFn: ({ pageParam }) => fetchPostPage("/api/feed", pageParam),
    getNextPageParam: (lastPage) =>
      lastPage.hasMore ? lastPage.nextCursor ?? undefined : undefined,
  });
}

/**
 * Loads cursor-paginated posts for a stable profile UUID.
 */
export function useProfilePosts(profileId: string | undefined) {
  const { user, status } = useAuth();
  return useInfiniteQuery({
    queryKey:
      user && profileId
        ? postKeys.profile(user.id, profileId)
        : ["posts", "profile", "signed-out", profileId],
    enabled:
      status === "authenticated" && Boolean(user) && Boolean(profileId),
    initialPageParam: null as string | null,
    staleTime: 15_000,
    queryFn: async ({ pageParam }) => {
      if (!profileId) throw new Error("A profile is required.");
      const params = new URLSearchParams({ authorId: profileId });
      if (pageParam) params.set("cursor", pageParam);
      return parsePage(
        await fetch(`/api/posts?${params.toString()}`, { cache: "no-store" }),
      );
    },
    getNextPageParam: (lastPage) =>
      lastPage.hasMore ? lastPage.nextCursor ?? undefined : undefined,
  });
}

/**
 * Retrieves one actual post and keeps the result isolated per authenticated viewer.
 */
export function usePostDetail(postId: string | undefined) {
  const { user, status } = useAuth();
  return useQuery({
    queryKey:
      user && postId
        ? postKeys.detail(user.id, postId)
        : ["posts", "detail", "signed-out", postId],
    enabled: status === "authenticated" && Boolean(user) && Boolean(postId),
    staleTime: 15_000,
    queryFn: async (): Promise<PostWithAuthor> => {
      if (!postId) throw new Error("A post is required.");
      const body = await parseApiResponse(
        await fetch(`/api/posts/${encodeURIComponent(postId)}`, {
          cache: "no-store",
        }),
      );
      const post =
        typeof body === "object" && body !== null && "post" in body
          ? body.post
          : undefined;
      const parsed = postSchema.safeParse(post);
      if (!parsed.success) throw new Error("The server returned an invalid post.");
      return parsed.data;
    },
  });
}

/**
 * Fetches the exact profile post count without transferring post rows.
 */
export function useProfilePostCount(profileId: string | undefined) {
  const { user, status } = useAuth();
  return useQuery({
    queryKey:
      user && profileId
        ? postKeys.count(user.id, profileId)
        : ["posts", "count", "signed-out", profileId],
    enabled: status === "authenticated" && Boolean(user) && Boolean(profileId),
    staleTime: 30_000,
    queryFn: async (): Promise<number> => {
      if (!profileId) throw new Error("A profile is required.");
      const params = new URLSearchParams({
        authorId: profileId,
        countOnly: "true",
      });
      const body = await parseApiResponse(
        await fetch(`/api/posts?${params.toString()}`, { cache: "no-store" }),
      );
      const parsed = z.object({ count: z.number().int().nonnegative() }).safeParse(body);
      if (!parsed.success) throw new Error("The server returned an invalid post count.");
      return parsed.data.count;
    },
  });
}

/**
 * Publishes a single draft without automatically retrying an ambiguous mutation.
 */
export function useCreatePost() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      content,
      image,
    }: {
      content: string;
      image: File | null;
    }): Promise<PostWithAuthor> => {
      const formData = new FormData();
      formData.set("content", content);
      if (image) formData.set("image", image);
      const body = await parseApiResponse(
        await fetch("/api/posts", { method: "POST", body: formData }),
      );
      const post =
        typeof body === "object" && body !== null && "post" in body
          ? body.post
          : undefined;
      const parsed = postSchema.safeParse(post);
      if (!parsed.success) throw new Error("The server returned an invalid post.");
      return parsed.data;
    },
    onSuccess: async (post) => {
      if (!user) return;
      queryClient.setQueryData(postKeys.detail(user.id, post.id), post);
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: postKeys.profile(user.id, post.user_id),
        }),
        queryClient.invalidateQueries({
          queryKey: postKeys.count(user.id, post.user_id),
        }),
      ]);
    },
  });
}

/**
 * Deletes a post and removes it from cached feed/profile pages with count updates.
 */
export function useDeletePost() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { notify } = useToast();

  return useMutation({
    mutationFn: async (post: PostWithAuthor) => {
      const body = await parseApiResponse(
        await fetch(`/api/posts/${encodeURIComponent(post.id)}`, {
          method: "DELETE",
        }),
      );
      const parsed = z
        .object({ deleted: z.literal(true), warning: z.string().nullable() })
        .safeParse(body);
      if (!parsed.success) throw new Error("The server returned an invalid deletion result.");
      return parsed.data;
    },
    onSuccess: async (result, post) => {
      if (!user) return;
      queryClient.setQueriesData<InfiniteData<PostPage, string | null>>(
        { queryKey: postKeys.feed(user.id) },
        (cached) =>
          cached
            ? {
                ...cached,
                pages: cached.pages.map((page) => ({
                  ...page,
                  posts: page.posts.filter((item) => item.id !== post.id),
                })),
              }
            : cached,
      );
      queryClient.setQueriesData<InfiniteData<PostPage, string | null>>(
        { queryKey: ["posts", "profile", user.id, post.user_id] },
        (cached) =>
          cached
            ? {
                ...cached,
                pages: cached.pages.map((page) => ({
                  ...page,
                  posts: page.posts.filter((item) => item.id !== post.id),
                })),
              }
            : cached,
      );
      queryClient.removeQueries({
        queryKey: postKeys.detail(user.id, post.id),
        exact: true,
      });
      queryClient.setQueryData<number>(
        postKeys.count(user.id, post.user_id),
        (count) => (count === undefined ? undefined : Math.max(0, count - 1)),
      );
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: postKeys.feed(user.id) }),
        queryClient.invalidateQueries({
          queryKey: postKeys.profile(user.id, post.user_id),
        }),
        queryClient.invalidateQueries({
          queryKey: postKeys.count(user.id, post.user_id),
        }),
      ]);
      notify({
        message: result.warning ?? "Post deleted.",
        variant: result.warning ? "error" : "success",
      });
    },
  });
}

/**
 * Deduplicates pages by UUID and preserves the server's newest-first order.
 */
export function flattenPostPages(
  pages: PostPage[] | undefined,
): PostWithAuthor[] {
  const posts = pages?.flatMap((page) => page.posts) ?? [];
  const seen = new Set<string>();
  return posts.filter((post) => {
    if (seen.has(post.id)) return false;
    seen.add(post.id);
    return true;
  });
}
