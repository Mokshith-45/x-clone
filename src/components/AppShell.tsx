"use client";
import { Bell, Home, LogOut, SunMoon, User } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import FollowButton from "@/components/FollowButton";
import { users } from "@/data/mock";
const item =
  "flex items-center gap-4 rounded-full p-3 text-xl hover:bg-surface";
export default function AppShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!localStorage.getItem("x.session")) router.replace("/login");
    else setReady(true);
  }, [router]);
  if (!ready) return <p className="p-6 text-muted">Loading…</p>;
  const theme = () => {
    const r = document.documentElement;
    r.dataset.theme = r.dataset.theme === "light" ? "dark" : "light";
  };
  const logout = () => {
    localStorage.removeItem("x.session");
    router.replace("/login");
  };
  return (
    <div className="mx-auto flex max-w-[1265px] justify-center">
      <nav className="fixed inset-x-0 bottom-0 z-10 flex justify-around border-t border-line bg-bg sm:sticky sm:top-0 sm:h-screen sm:flex-col sm:justify-start sm:gap-1 sm:border-0 sm:p-2 xl:w-64">
        <div className="hidden p-3 text-3xl font-black sm:block">𝕏</div>
        <Link href="/home" className={`${item} font-bold`}>
          <Home />
          <span className="hidden xl:inline">Home</span>
        </Link>
        <Link href="/notifications" className={item} aria-label="Notifications">
          <Bell />
          <span className="hidden xl:inline">Notifications</span>
        </Link>
        <Link href="/u/demo" className={item} aria-label="Profile">
          <User />
          <span className="hidden xl:inline">Profile</span>
        </Link>
        <button onClick={theme} className={item} aria-label="Switch theme">
          <SunMoon />
          <span className="hidden xl:inline">Theme</span>
        </button>
        <button
          onClick={logout}
          className={`${item} sm:mt-auto`}
          aria-label="Log out"
        >
          <LogOut />
          <span className="hidden xl:inline">Log out</span>
        </button>
      </nav>
      <main className="min-h-screen w-full max-w-[600px] border-x border-line pb-16">
        {children}
      </main>
      <aside className="hidden w-[350px] p-4 lg:block">
        <section className="mt-4 rounded-2xl border border-line p-4">
          <h2 className="text-xl font-extrabold">Who to follow</h2>
          {users.slice(1, 4).map((u) => (
            <div key={u.id} className="mt-3 flex items-center gap-3">
              <img src={u.avatar} alt="" className="size-10 rounded-full" />
              <Link href={`/u/${u.handle}`} className="min-w-0 flex-1">
                <div className="truncate font-bold">{u.name}</div>
                <div className="text-muted">@{u.handle}</div>
              </Link>
              <FollowButton id={u.id} />
            </div>
          ))}
        </section>
      </aside>
    </div>
  );
}
