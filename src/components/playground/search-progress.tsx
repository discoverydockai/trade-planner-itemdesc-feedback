"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

interface SearchProgressProps {
  active: boolean;
}

// Simulated stages. Even when the underlying APIs are a single call, cycling
// through these gives the user clear, legible feedback that work is happening.
const MESSAGES = [
  { lead: "Reading your description", detail: "identifying the commodity" },
  { lead: "Matching a tariff code", detail: "checking the harmonised schedule" },
  { lead: "Cross-referencing duty rates", detail: "finding the most accurate match" },
  { lead: "Checking destination rules", detail: "duties, taxes and thresholds" },
  { lead: "Gathering required documents", detail: "for this lane and commodity" },
];

const MESSAGE_MS = 1600;

/**
 * Spinner plus a single cycling message, shown between the search bar and the
 * results while a search runs. The caller owns the height of the slot this
 * sits in, so mounting and unmounting this component never shifts the page.
 */
export function SearchProgress({ active }: SearchProgressProps) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (!active) return;
    setIndex(0);
    const id = setInterval(() => {
      setIndex((i) => (i + 1) % MESSAGES.length);
    }, MESSAGE_MS);
    return () => clearInterval(id);
  }, [active]);

  if (!active) return null;

  const { lead, detail } = MESSAGES[index];

  return (
    <>
      {/* Announced once. The visible copy cycles every 1.6s, which would make a
          screen reader chatter if it were the live region. */}
      <span role="status" aria-live="polite" className="sr-only">
        Loading results…
      </span>
      <div
        className="flex items-center justify-center gap-2 text-sm"
        aria-hidden="true"
      >
        <Loader2
          className="h-4 w-4 shrink-0 animate-spin text-fedex-purple"
          strokeWidth={2}
        />
        <span key={index} className="animate-fade-in">
          <span className="font-semibold text-text-primary">{lead}</span>{" "}
          <span className="text-text-secondary">— {detail}</span>
        </span>
      </div>
    </>
  );
}
