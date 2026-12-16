// Confirms successful email verification and directs the user to sign in.
import Link from "next/link";
import InlineNotice from "@/components/ui/InlineNotice";

/**
 * Shows the verified-email state after Supabase accepts the confirmation token.
 */
export default async function ConfirmedPage({
  searchParams,
}: {
  searchParams: Promise<{ session?: string }>;
}) {
  const { session } = await searchParams;
  const sessionActive = session === "active";

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-4 p-6">
      <div className="flex size-14 items-center justify-center rounded-full bg-surface text-brand">
        <span aria-hidden="true" className="text-2xl">✓</span>
      </div>
      <h1 className="text-3xl font-extrabold">Your email is confirmed</h1>
      <InlineNotice
        tone="success"
        title={sessionActive ? "Confirmation complete" : "Next step"}
        message={
          sessionActive
            ? "Your email was confirmed, but the confirmation session could not be cleared. You may already be signed in."
            : "Your email is confirmed. Please sign in with the email address you registered with."
        }
      />
      <Link
        href={sessionActive ? "/home" : "/login"}
        className="rounded-full bg-text p-3 text-center font-bold text-bg"
      >
        {sessionActive ? "Continue to X" : "Sign in"}
      </Link>
    </main>
  );
}
