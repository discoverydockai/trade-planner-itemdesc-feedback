"use client";

import { HelpCircle } from "lucide-react";
import { useLearn } from "@/lib/learn-context";

/** Persistent header button that opens the Learn drawer at the topic index. */
export function LearnToggle() {
  const { open, openLearn } = useLearn();
  return (
    <button
      type="button"
      onClick={() => openLearn()}
      aria-label="Open Learn panel"
      aria-pressed={open}
      className={`h-8 w-8 rounded-full flex items-center justify-center transition-colors ${
        open
          ? "bg-white text-fedex-purple"
          : "text-white/80 hover:text-white hover:bg-white/15"
      }`}
    >
      <HelpCircle className="h-4 w-4" strokeWidth={1.75} />
    </button>
  );
}
