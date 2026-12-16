"use client";

// Exposes real account discovery as a protected, mobile-friendly route.
import PeopleDirectory from "@/components/PeopleDirectory";

/**
 * Hosts the paginated directory of registered accounts.
 */
export default function PeoplePage() {
  return (
    <>
      <header className="sticky top-0 z-[1] border-b border-line bg-bg/85 p-4 backdrop-blur">
        <h1 className="text-xl font-extrabold">People</h1>
      </header>
      <PeopleDirectory />
    </>
  );
}
