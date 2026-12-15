"use client";

import { useParams } from "next/navigation";
import DefaultAvatar from "@/components/DefaultAvatar";
import { useProfileByUsername } from "@/hooks/useProfile";

// Loads a real public profile and leaves its unimplemented social data empty.
export default function Profile() {
  const { handle } = useParams<{ handle: string }>();
  const { data: profile, isPending, isError, refetch } =
    useProfileByUsername(handle);

  if (isPending) {
    return <p className="p-4 text-muted">Loading profile…</p>;
  }

  if (isError) {
    return (
      <section className="flex flex-col gap-3 p-4">
        <h1 className="text-xl font-extrabold">Profile unavailable</h1>
        <p className="text-muted">
          We couldn't load this profile. Check your connection and try again.
        </p>
        <button
          onClick={() => void refetch()}
          className="w-fit rounded-full bg-brand px-4 py-2 font-bold text-white"
        >
          Try again
        </button>
      </section>
    );
  }

  if (!profile) {
    return <p className="p-4 text-muted">That profile could not be found.</p>;
  }

  return (
    <>
      <div className="h-36 bg-surface" />
      <section className="border-b border-line p-4">
        <DefaultAvatar
          src={profile.avatar_url}
          name={profile.display_name}
          className="-mt-16 size-24 border-4 border-bg"
        />
        <h1 className="mt-3 text-xl font-extrabold">{profile.display_name}</h1>
        <p className="text-muted">@{profile.username}</p>
        <p className="my-3">{profile.bio?.trim() || "No bio yet."}</p>
      </section>
      <section className="p-6 text-muted">
        Posts and follower counts will appear when social features are connected.
      </section>
    </>
  );
}
