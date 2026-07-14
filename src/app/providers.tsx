"use client";

import { AuthProvider } from "@/lib/auth-context";

/**
 * Client-side providers mounted in the root layout so every page (and the
 * shared header) can read auth state. Kept thin so the layout stays a server
 * component.
 */
export function Providers({ children }: { children: React.ReactNode }) {
  return <AuthProvider>{children}</AuthProvider>;
}
