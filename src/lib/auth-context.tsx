"use client";

import * as React from "react";
import type { AuthUser } from "@/lib/types";

interface AuthContextValue {
  /** The signed-in user, or null when logged out. */
  user: AuthUser | null;
  /** True once the initial localStorage read has happened (avoids redirect flashes). */
  ready: boolean;
  /** Sign in with any details — demo only, no real credential check. */
  signIn: (user: AuthUser) => void;
  /** Sign out and clear the stored session. */
  signOut: () => void;
}

const AuthContext = React.createContext<AuthContextValue | null>(null);

const STORAGE_KEY = "cp-auth";

/**
 * Demo-grade auth. Persists the signed-in user to localStorage so the session
 * survives reloads and navigation. There is no real credential verification —
 * this is a workshop prototype. Mirrors the LearnProvider pattern so any
 * descendant (header, estimator) can read auth state via useAuth().
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = React.useState<AuthUser | null>(null);
  const [ready, setReady] = React.useState(false);

  // Hydrate from localStorage once on mount.
  React.useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) setUser(JSON.parse(raw) as AuthUser);
    } catch {
      // ignore malformed / unavailable storage
    }
    setReady(true);
  }, []);

  const signIn = React.useCallback((next: AuthUser) => {
    setUser(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage failures
    }
  }, []);

  const signOut = React.useCallback(() => {
    setUser(null);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  const value = React.useMemo(
    () => ({ user, ready, signIn, signOut }),
    [user, ready, signIn, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = React.useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an <AuthProvider>");
  }
  return ctx;
}
