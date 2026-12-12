"use client";
import { useState } from "react";
import PostCard from "@/components/PostCard";
import PostComposer from "@/components/PostComposer";
import { usePosts } from "@/hooks/usePosts";
export default function HomePage() {
  const { data, isPending, isError, add, like, remove, following } = usePosts();
  const [tab, setTab] = useState<"For you" | "Following">("For you");
  const [limit, setLimit] = useState(8);
  const list = (data ?? [])
    .filter(
      (p) =>
        tab === "For you" ||
        p.authorId === "me" ||
        following.includes(p.authorId),
    )
    .sort((a, b) => b.createdAt - a.createdAt);
  return (
    <>
      <header className="sticky top-0 flex border-b border-line bg-bg/85 backdrop-blur">
        {(["For you", "Following"] as const).map((t) => (
          <button
            key={t}
            onClick={() => {
              setTab(t);
              setLimit(8);
            }}
            className={`flex-1 py-4 hover:bg-surface ${tab === t ? "font-bold" : "text-muted"}`}
          >
            <span className={tab === t ? "border-b-4 border-brand pb-3" : ""}>
              {t}
            </span>
          </button>
        ))}
      </header>
      <PostComposer onPost={add} />
      {isPending && <p className="p-4 text-muted">Loading posts…</p>}
      {isError && (
        <p className="p-4">Posts didn’t load. Refresh to try again.</p>
      )}
      {data && !list.length && (
        <p className="p-4 text-muted">No posts yet. Write the first one.</p>
      )}
      {list.slice(0, limit).map((p) => (
        <PostCard
          key={p.id}
          post={p}
          onLike={() => like(p.id)}
          onDelete={() => remove(p.id)}
        />
      ))}
      {limit < list.length && (
        <button
          onClick={() => setLimit(limit + 8)}
          className="w-full p-4 text-brand"
        >
          Load more
        </button>
      )}
    </>
  );
}
