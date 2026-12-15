import { ArrowLeft } from "lucide-react";
import Link from "next/link";

// Explains that post details are unavailable until the posts backend is built.
export default function Detail() {
  return (
    <>
      <Link href="/home" className="flex items-center gap-3 p-4 text-xl font-bold">
        <ArrowLeft aria-hidden="true" />
        Home
      </Link>
      <section className="flex flex-col gap-3 p-6">
        <h1 className="text-xl font-extrabold">Post unavailable</h1>
        <p className="text-muted">
          Post details are not connected yet. No demo post data is being shown.
        </p>
      </section>
    </>
  );
}
