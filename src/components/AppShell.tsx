"use client";

// Provides responsive authenticated navigation and shared account discovery.
import { Bell, Home, LogOut, SunMoon, UsersRound } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import DefaultAvatar from "@/components/DefaultAvatar";
import { useAuth } from "@/contexts/auth-context";
import { useCurrentProfile } from "@/hooks/useProfile";
import { useRealtimeNotifications } from "@/hooks/useRealtimeNotifications";
import { useUnreadNotificationCount } from "@/hooks/useNotifications";
import { createClient } from "@/lib/supabase/client";
import NotificationBadge from "@/components/NotificationBadge";
import WhoToFollow from "@/components/WhoToFollow";

const item =
  "flex items-center gap-4 rounded-full p-3 text-xl hover:bg-surface";

/**
 * Marks the exact route and its nested screens as the active navigation item.
 */
function isActiveRoute(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * Renders authenticated navigation, one notification channel, and the unread badge.
 */
export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { status, error: authError } = useAuth();
  const profileQuery = useCurrentProfile();
  const unreadNotifications = useUnreadNotificationCount();
  const [logoutError, setLogoutError] = useState("");
  useRealtimeNotifications();

  useEffect(() => {
    if (status === "unauthenticated") router.replace("/login");
  }, [router, status]);

  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem("x.theme");
      if (savedTheme === "light" || savedTheme === "dark") {
        document.documentElement.dataset.theme = savedTheme;
      }
    } catch (error) {
      if (!(error instanceof DOMException) || error.name !== "SecurityError") {
        throw error;
      }
    }
  }, []);

  const theme = () => {
    const root = document.documentElement;
    const nextTheme = root.dataset.theme === "light" ? "dark" : "light";
    root.dataset.theme = nextTheme;
    try {
      localStorage.setItem("x.theme", nextTheme);
    } catch (error) {
      if (!(error instanceof DOMException) || error.name !== "SecurityError") {
        throw error;
      }
    }
  };

  const logout = async () => {
    setLogoutError("");
    try {
      const { error } = await createClient().auth.signOut();
      if (error) {
        setLogoutError("We couldn't sign you out. Please try again.");
        return;
      }

      queryClient.clear();
      try {
        localStorage.removeItem("x.session");
        localStorage.removeItem("x2.posts");
        localStorage.removeItem("x2.replies");
        localStorage.removeItem("x2.following");
      } catch (error) {
        if (!(error instanceof DOMException) || error.name !== "SecurityError") {
          throw error;
        }
      }
      router.replace("/login");
      router.refresh();
    } catch {
      setLogoutError("We couldn't sign you out. Please try again.");
    }
  };

  if (status === "loading" || profileQuery.isPending) {
    return <p className="p-6 text-muted">Loading your account…</p>;
  }

  if (status !== "authenticated") {
    return <p className="p-6 text-muted">Returning to sign in…</p>;
  }

  if (authError || profileQuery.isError || !profileQuery.data) {
    return (
      <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center gap-4 p-6">
        <h1 className="text-2xl font-extrabold">Your profile is unavailable</h1>
        <p className="text-muted">
          We couldn&apos;t load your profile. If this account was just created, the
          database signup trigger may need investigation. Your account has not
          been replaced with demo data.
        </p>
        <button
          onClick={() => void profileQuery.refetch()}
          className="w-fit rounded-full bg-brand px-4 py-2 font-bold text-white"
        >
          Try again
        </button>
        {logoutError && (
          <p role="alert" className="text-red-500">
            {logoutError}
          </p>
        )}
        <button onClick={() => void logout()} className="text-brand">
          Log out
        </button>
      </main>
    );
  }

  const profile = profileQuery.data;
  const profileHref = `/u/${encodeURIComponent(profile.username)}`;
  const isNotificationsActive = isActiveRoute(pathname, "/notifications");
  const isProfileActive = isActiveRoute(pathname, profileHref);
  return (
    <div className="mx-auto flex max-w-[1265px] justify-center">
      <nav className="fixed inset-x-0 bottom-0 z-10 flex justify-around border-t border-line bg-bg sm:sticky sm:top-0 sm:h-screen sm:flex-col sm:justify-start sm:gap-1 sm:border-0 sm:p-2 xl:w-64">
        <div className="hidden p-3 text-3xl font-black sm:block">𝕏</div>
        <Link
          href="/home"
          className={`${item} ${isActiveRoute(pathname, "/home") ? "font-bold" : ""}`}
          aria-current={isActiveRoute(pathname, "/home") ? "page" : undefined}
        >
          <Home aria-hidden="true" />
          <span className="hidden xl:inline">Home</span>
        </Link>
        <Link
          href="/notifications"
          className={`${item} relative ${isNotificationsActive ? "font-bold" : ""}`}
          aria-current={isNotificationsActive ? "page" : undefined}
          aria-label={
            unreadNotifications.data
              ? `Notifications, ${unreadNotifications.data} unread`
              : "Notifications"
          }
        >
          <span className="relative">
            <Bell aria-hidden="true" />
            <NotificationBadge count={unreadNotifications.data} />
          </span>
          <span className="hidden xl:inline">Notifications</span>
        </Link>
        <Link
          href="/people"
          className={`${item} ${isActiveRoute(pathname, "/people") ? "font-bold" : ""}`}
          aria-current={isActiveRoute(pathname, "/people") ? "page" : undefined}
          aria-label="People"
        >
          <UsersRound aria-hidden="true" />
          <span className="hidden xl:inline">People</span>
        </Link>
        <Link
          href={profileHref}
          className={`${item} ${isProfileActive ? "font-bold" : ""}`}
          aria-current={isProfileActive ? "page" : undefined}
          aria-label="Profile"
        >
          <DefaultAvatar
            src={profile.avatar_url}
            name={profile.display_name}
            className="size-7"
          />
          <span className="hidden xl:inline">Profile</span>
        </Link>
        <button onClick={theme} className={item} aria-label="Switch theme">
          <SunMoon aria-hidden="true" />
          <span className="hidden xl:inline">Theme</span>
        </button>
        <div className="hidden items-center gap-3 p-3 sm:flex sm:mt-auto">
          <DefaultAvatar
            src={profile.avatar_url}
            name={profile.display_name}
          />
          <div className="min-w-0">
            <p className="truncate font-bold">{profile.display_name}</p>
            <p className="truncate text-sm text-muted">@{profile.username}</p>
          </div>
        </div>
        <button
          onClick={() => void logout()}
          className={item}
          aria-label="Log out"
        >
          <LogOut aria-hidden="true" />
          <span className="hidden xl:inline">Log out</span>
        </button>
        {logoutError && (
          <p role="alert" className="px-3 text-sm text-red-500">
            {logoutError}
          </p>
        )}
      </nav>
      <main className="min-h-screen w-full max-w-[600px] border-x border-line pb-16">
        {children}
      </main>
      <aside className="hidden w-[350px] p-4 lg:block">
        <section className="mt-4 rounded-2xl border border-line p-4">
          <h2 className="text-xl font-extrabold">Your account</h2>
          <Link
            href={`/u/${encodeURIComponent(profile.username)}`}
            className="mt-3 flex items-center gap-3"
          >
            <DefaultAvatar
              src={profile.avatar_url}
              name={profile.display_name}
            />
            <span className="min-w-0">
              <span className="block truncate font-bold">
                {profile.display_name}
              </span>
              <span className="block truncate text-muted">
                @{profile.username}
              </span>
            </span>
          </Link>
        </section>
        <WhoToFollow />
      </aside>
    </div>
  );
}
