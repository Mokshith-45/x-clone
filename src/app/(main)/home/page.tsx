"use client";

import PostComposer from "@/components/PostComposer";
import { useCurrentProfile } from "@/hooks/useProfile";

// Shows an honest empty timeline until feed and posting APIs are implemented.
export default function HomePage() {
  const { data: profile } = useCurrentProfile();

  return (
    <>
      <header className="sticky top-0 border-b border-line bg-bg/85 p-4 backdrop-blur">
        <h1 className="text-xl font-extrabold">Home</h1>
      </header>
      <PostComposer
        disabled
        displayName={profile?.display_name ?? "Your profile"}
        avatarUrl={profile?.avatar_url ?? null}
      />
      <section className="flex flex-col items-center gap-3 p-8 text-center">
        <h2 className="text-2xl font-extrabold">Welcome to X</h2>
        <p className="max-w-sm text-muted">
          Your timeline is currently empty. Posts from accounts you follow will
          appear here once the feed is connected.
        </p>
        <p className="text-sm text-muted">
          Posting and social actions will be available in a later phase.
        </p>
      </section>
    </>
  );
}
