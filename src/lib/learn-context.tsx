"use client";

import * as React from "react";
import { LearnDrawer } from "@/components/learn/learn-drawer";

interface LearnContextValue {
  /** Whether the Learn drawer is open. */
  open: boolean;
  /** The glossary slug the drawer should show, or null for the topic index. */
  activeSlug: string | null;
  /** Open the drawer, optionally to a specific article slug. */
  openLearn: (slug?: string) => void;
  /** Close the drawer. */
  closeLearn: () => void;
}

const LearnContext = React.createContext<LearnContextValue | null>(null);

/**
 * Holds Learn-drawer state and renders a single <LearnDrawer />. Any descendant
 * — inline glossary popovers, the header button, MDX cross-links — can open the
 * drawer via useLearn() without prop threading.
 */
export function LearnProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = React.useState(false);
  const [activeSlug, setActiveSlug] = React.useState<string | null>(null);

  const openLearn = React.useCallback((slug?: string) => {
    setActiveSlug(slug ?? null);
    setOpen(true);
  }, []);

  const closeLearn = React.useCallback(() => setOpen(false), []);

  const value = React.useMemo(
    () => ({ open, activeSlug, openLearn, closeLearn }),
    [open, activeSlug, openLearn, closeLearn]
  );

  return (
    <LearnContext.Provider value={value}>
      {children}
      <LearnDrawer />
    </LearnContext.Provider>
  );
}

export function useLearn(): LearnContextValue {
  const ctx = React.useContext(LearnContext);
  if (!ctx) {
    throw new Error("useLearn must be used within a <LearnProvider>");
  }
  return ctx;
}
