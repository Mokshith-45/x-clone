"use client";

// Loads replies and coordinates creation, deletion, and shared engagement counts.
import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
  type InfiniteData,
} from "@tanstack/react-query";
import { z } from "zod";
import { useAuth } from "@/contexts/auth-context";
import { useToast } from "@/contexts/toast-context";
import { parseApiResponse } from "@/lib/api-response";
import { REPLY_PAGE_SIZE, type ReplyPageResponse } from "@/lib/replies/contracts";
import { updatePostEngagementCaches, postKeys } from "@/hooks/usePosts";

const replySchema = z.object({
  id: z.string().uuid(),
  post_id: z.string().uuid(),
  user_id: z.string().uuid(),
  content: z.string(),
  created_at: z.string().datetime({ offset: true }),
  author: z.object({
    id: z.string().uuid(),
    username: z.string(),
    display_name: z.string(),
    avatar_url: z.string().nullable(),
  }),
  isOwner: z.boolean(),
});

const replyPageSchema = z.object({
  replies: z.array(replySchema),
  nextCursor: z.string().nullable(),
  hasMore: z.boolean(),
  replyCount: z.number().int().nonnegative(),
});

const createReplyResultSchema = z.object({
  reply: replySchema,
  replyCount: z.number().int().nonnegative().nullable(),
  warning: z.string().nullable(),
});

const deleteReplyResultSchema = z.object({
  deleted: z.literal(true),
  postId: z.string().uuid(),
  replyCount: z.number().int().nonnegative().nullable(),
  warning: z.string().nullable(),
});

export const replyKeys = {
  list: (viewerId: string, postId: string) =>
    ["replies", viewerId, postId] as const,
};

/**
 * Loads oldest-first cursor pages while keeping each conversation viewer-scoped.
 */
export function useReplies(postId: string | undefined) {
  const { user, status } = useAuth();
  return useInfiniteQuery({
    queryKey:
      user && postId
        ? replyKeys.list(user.id, postId)
        : ["replies", "signed-out", postId],
    enabled: status === "authenticated" && Boolean(user) && Boolean(postId),
    initialPageParam: null as string | null,
    staleTime: 15_000,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    queryFn: async ({ pageParam }): Promise<ReplyPageResponse> => {
      if (!postId) throw new Error("A post is required.");
      const params = new URLSearchParams({ limit: String(REPLY_PAGE_SIZE) });
      if (pageParam) params.set("cursor", pageParam);
      const body = await parseApiResponse(
        await fetch(
          `/api/posts/${encodeURIComponent(postId)}/replies?${params.toString()}`,
          { cache: "no-store" },
        ),
      );
      const parsed = replyPageSchema.safeParse(body);
      if (!parsed.success) throw new Error("The server returned an invalid reply page.");
      return parsed.data;
    },
    getNextPageParam: (lastPage) =>
      lastPage.hasMore ? lastPage.nextCursor ?? undefined : undefined,
  });
}

/**
 * Creates a reply once, preserves the draft on failure, and refreshes the count.
 */
export function useCreateReply(postId: string) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { notify } = useToast();

  return useMutation({
    mutationKey: ["reply-create", user?.id ?? "signed-out", postId],
    retry: false,
    mutationFn: async (content: string) => {
      const body = await parseApiResponse(
        await fetch(`/api/posts/${encodeURIComponent(postId)}/replies`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ content }),
        }),
      );
      const parsed = createReplyResultSchema.safeParse(body);
      if (!parsed.success) throw new Error("The server returned an invalid reply.");
      return parsed.data;
    },
    onSuccess: async (result) => {
      const replyCount = result.replyCount;
      if (user && replyCount !== null) {
        updatePostEngagementCaches(queryClient, user.id, postId, (post) => ({
          ...post,
          engagement: { ...post.engagement, replyCount },
        }));
      }
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: replyKeys.list(user?.id ?? "signed-out", postId),
        }),
        ...(user && replyCount === null
          ? [
              queryClient.invalidateQueries({ queryKey: postKeys.feed(user.id) }),
              queryClient.invalidateQueries({
                queryKey: ["posts", "profile", user.id],
              }),
              queryClient.invalidateQueries({
                queryKey: postKeys.detail(user.id, postId),
              }),
            ]
          : []),
      ]);
      notify({
        message: result.warning ?? "Your reply was posted.",
        variant: result.warning ? "error" : "success",
      });
    },
    onError: (error) => {
      notify({
        message: error instanceof Error ? error.message : "Unable to post your reply.",
        variant: "error",
      });
    },
  });
}

/**
 * Removes only a confirmed deleted reply and reconciles every cached post count.
 */
export function useDeleteReply(postId: string) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { notify } = useToast();
  const queryKey = replyKeys.list(user?.id ?? "signed-out", postId);

  return useMutation({
    mutationKey: ["reply-delete", user?.id ?? "signed-out", postId],
    mutationFn: async (replyId: string) => {
      const body = await parseApiResponse(
        await fetch(`/api/replies/${encodeURIComponent(replyId)}`, {
          method: "DELETE",
        }),
      );
      const parsed = deleteReplyResultSchema.safeParse(body);
      if (!parsed.success) throw new Error("The server returned an invalid deletion result.");
      return { ...parsed.data, replyId };
    },
    onSuccess: async (result) => {
      const replyCount = result.replyCount;
      queryClient.setQueryData<InfiniteData<ReplyPageResponse, string | null>>(
        queryKey,
        (cached) =>
          cached
            ? {
                ...cached,
                pages: cached.pages.map((page) => ({
                  ...page,
                  replies: page.replies.filter((reply) => reply.id !== result.replyId),
                  replyCount: replyCount ?? page.replyCount,
                })),
              }
            : cached,
      );

      if (user && replyCount !== null) {
        updatePostEngagementCaches(queryClient, user.id, result.postId, (post) => ({
          ...post,
          engagement: { ...post.engagement, replyCount },
        }));
      }
      await Promise.all([
        queryClient.invalidateQueries({ queryKey }),
        ...(user && replyCount === null
          ? [
              queryClient.invalidateQueries({ queryKey: postKeys.feed(user.id) }),
              queryClient.invalidateQueries({
                queryKey: ["posts", "profile", user.id],
              }),
              queryClient.invalidateQueries({
                queryKey: postKeys.detail(user.id, result.postId),
              }),
            ]
          : []),
      ]);
      notify({
        message: result.warning ?? "Reply deleted.",
        variant: result.warning ? "error" : "success",
      });
    },
    onError: (error) => {
      notify({
        message: error instanceof Error ? error.message : "Unable to delete this reply.",
        variant: "error",
      });
    },
  });
}
