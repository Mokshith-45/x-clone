"use client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { graph, posts, replies } from "@/data/mock";
import { read, write } from "@/services/posts";
import type { Post, Reply } from "@/types";

function useStored<T>(key: string, initial: T) {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: [key],
    queryFn: () => read(key, initial),
  });
  const update = (fn: (v: T) => T) => {
    const next = fn(qc.getQueryData<T>([key]) ?? initial);
    qc.setQueryData([key], next);
    write(key, next);
  };
  return [query, update] as const;
}
export function usePosts() {
  const [query, update] = useStored<Post[]>("posts", posts);
  const [rq, setReplies] = useStored<Reply[]>("replies", replies);
  const [fq, setFollowing] = useStored<string[]>("following", graph.me);
  const following = fq.data ?? [];
  return {
    ...query,
    following,
    replies: rq.data ?? [],
    add: (text: string, image?: string) =>
      update((p) => [
        {
          id: crypto.randomUUID(),
          authorId: "me",
          text,
          image,
          createdAt: Date.now(),
          likes: 0,
          liked: false,
          replies: 0,
        },
        ...p,
      ]),
    remove: (id: string) => update((p) => p.filter((x) => x.id !== id)),
    like: (id: string) =>
      update((p) =>
        p.map((x) =>
          x.id === id
            ? { ...x, liked: !x.liked, likes: x.likes + (x.liked ? -1 : 1) }
            : x,
        ),
      ),
    reply: (postId: string, text: string) => {
      setReplies((r) => [
        ...r,
        { id: crypto.randomUUID(), postId, authorId: "me", text },
      ]);
      update((p) =>
        p.map((x) => (x.id === postId ? { ...x, replies: x.replies + 1 } : x)),
      );
    },
    follow: (id: string) =>
      setFollowing((f) =>
        f.includes(id) ? f.filter((x) => x !== id) : [...f, id],
      ),
  };
}
