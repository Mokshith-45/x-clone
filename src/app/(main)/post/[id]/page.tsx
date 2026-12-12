"use client";
import { ArrowLeft } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import PostCard from "@/components/PostCard";
import PostComposer from "@/components/PostComposer";
import { users } from "@/data/mock";
import { usePosts } from "@/hooks/usePosts";
export default function Detail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data, replies, like, remove, reply } = usePosts();
  if (!data) return <p className="p-4 text-muted">Loading post…</p>;
  const post = data.find((p) => p.id === id);
  return (
    <>
      <button
        onClick={() => router.back()}
        className="flex gap-4 p-4 text-xl font-bold"
      >
        <ArrowLeft />
        Post
      </button>
      {!post ? (
        <p className="p-4">This post was deleted.</p>
      ) : (
        <>
          <PostCard
            post={post}
            onLike={() => like(id)}
            onDelete={() => {
              remove(id);
              router.back();
            }}
          />
          <PostComposer replying onPost={(text) => reply(id, text)} />
          {replies
            .filter((r) => r.postId === id)
            .map((r) => {
              const u = users.find((x) => x.id === r.authorId) ?? users[0];
              return (
                <div key={r.id} className="flex gap-3 border-b border-line p-4">
                  <img src={u.avatar} alt="" className="size-10 rounded-full" />
                  <div>
                    <b>{u.name}</b>{" "}
                    <span className="text-muted">@{u.handle}</span>
                    <p>{r.text}</p>
                  </div>
                </div>
              );
            })}
        </>
      )}
    </>
  );
}
