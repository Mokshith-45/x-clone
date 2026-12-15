"use client";

import type { User } from "@supabase/supabase-js";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";

export type AuthStatus = "loading" | "authenticated" | "unauthenticated";

type AuthContextValue = {
  user: User | null;
  status: AuthStatus;
  error: string | null;
  refreshUser: () => Promise<User | null>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

// Provides one verified Supabase user state to the client-side application.
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [error, setError] = useState<string | null>(null);
  const activeUserId = useRef<string | null>(null);

  const applyUser = useCallback(
    (nextUser: User | null) => {
      if (activeUserId.current && activeUserId.current !== nextUser?.id) {
        queryClient.clear();
      }
      activeUserId.current = nextUser?.id ?? null;
      setUser(nextUser);
      setStatus(nextUser ? "authenticated" : "unauthenticated");
    },
    [queryClient],
  );

  const refreshUser = useCallback(async () => {
    const supabase = createClient();
    const { data, error: authError } = await supabase.auth.getUser();

    if (authError && authError.name !== "AuthSessionMissingError") {
      setError("We couldn't verify your session. Refresh the page to try again.");
      applyUser(null);
      throw authError;
    }

    setError(null);
    applyUser(data.user);
    return data.user;
  }, [applyUser]);

  useEffect(() => {
    let active = true;
    let authChanged = false;
    const supabase = createClient();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "INITIAL_SESSION") return;
      authChanged = true;

      if (event === "SIGNED_OUT") {
        queryClient.clear();
        applyUser(null);
        setError(null);
      } else if (session?.user) {
        applyUser(session.user);
        setError(null);
      }
    });

    void supabase.auth
      .getUser()
      .then(({ data, error: authError }) => {
        if (!active || authChanged) return;
        if (authError && authError.name !== "AuthSessionMissingError") {
          setError(
            "We couldn't verify your session. Refresh the page to try again.",
          );
          applyUser(null);
          return;
        }

        applyUser(data.user);
      })
      .catch(() => {
        if (!active || authChanged) return;
        setError("We couldn't reach Supabase to verify your session.");
        applyUser(null);
      });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [applyUser, queryClient]);

  return (
    <AuthContext.Provider value={{ user, status, error, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

// Reads the shared authentication state and enforces provider usage.
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider.");
  }
  return context;
}
