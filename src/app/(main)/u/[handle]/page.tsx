"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import FollowButton from "@/components/FollowButton";
import PostCard from "@/components/PostCard";
import { graph, users } from "@/data/mock";
import { usePosts } from "@/hooks/usePosts";
export default function Profile() {
  const { handle } = useParams<{ handle: string }>();
  const { data = [], following, replies, like, remove } = usePosts();
  const [tab, setTab] = useState("Posts");
  const u = users.find((x) => x.handle === handle);
  if (!u) return <p className="p-4">That account doesn’t exist.</p>;
  const follows = (id: string) => (id === "me" ? following : (graph[id] ?? []));
  const followers = users.filter((x) => follows(x.id).includes(u.id));
  const followed = users.filter((x) => follows(u.id).includes(x.id));
  const mine = data.filter((p) => p.authorId === u.id);
  const posts =
    tab === "Media"
      ? mine.filter((p) => p.image)
      : tab === "Replies"
        ? data.filter((p) =>
            replies.some((r) => r.postId === p.id && r.authorId === u.id),
          )
        : mine;
  const people =
    tab === "Followers" ? followers : tab === "Following" ? followed : null;
  return (
    <>
      <div className="h-36 bg-surface" />
      <div className="border-b border-line p-4">
        <div className="-mt-16 flex items-end justify-between">
          <img
            src={u.avatar}
            alt=""
            className="size-24 rounded-full border-4 border-bg"
          />
          {u.id !== "me" && <FollowButton id={u.id} />}
        </div>
        <h1 className="mt-2 text-xl font-extrabold">{u.name}</h1>
        <p className="text-muted">@{u.handle}</p>
        <p className="my-2">{u.bio}</p>
        <p className="text-muted">{u.location}, joined January 2026</p>
        <div className="mt-2 flex gap-4">
          <button onClick={() => setTab("Following")}>
            <b>{followed.length}</b>{" "}
            <span className="text-muted">Following</span>
          </button>
          <button onClick={() => setTab("Followers")}>
            <b>{followers.length}</b>{" "}
            <span className="text-muted">Followers</span>
          </button>
        </div>
      </div>
      <div className="flex border-b border-line">
        {["Posts", "Replies", "Media"].map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 py-3 ${tab === t ? "border-b-4 border-brand font-bold" : "text-muted"}`}
          >
            {t}
          </button>
        ))}
      </div>
      {people
        ? people.map((p) => (
            <Link
              key={p.id}
              href={`/u/${p.handle}`}
              className="flex items-center gap-3 border-b border-line p-4"
            >
              <img src={p.avatar} alt="" className="size-10 rounded-full" />
              <b>{p.name}</b>
              <span className="text-muted">@{p.handle}</span>
            </Link>
          ))
        : posts.map((p) => (
            <PostCard
              key={p.id}
              post={p}
              onLike={() => like(p.id)}
              onDelete={() => remove(p.id)}
            />
          ))}
      {!(people ?? posts).length && (
        <p className="p-4 text-muted">Nothing to show yet.</p>
      )}
    </>
  );
}
