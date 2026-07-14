"use client";

import { Info } from "lucide-react";
import { getMicroExplanation } from "@/content/microExplanations";
import { useLearn } from "@/lib/learn-context";
import { cn } from "@/lib/utils";

interface InlineMicroExplanationProps {
  /** Matches a MicroExplanation id in microExplanations.ts. */
  topicId: string;
  /** When set, the whole caption opens the Learn drawer at this article slug. */
  learnMoreSlug?: string;
  className?: string;
}

/**
 * One always-visible line of plain-language context shown under a result.
 * Reads as a caption, not an alert. Renders nothing if no match is found.
 */
export function InlineMicroExplanation({
  topicId,
  learnMoreSlug,
  className,
}: InlineMicroExplanationProps) {
  const { openLearn } = useLearn();
  const entry = getMicroExplanation(topicId);

  if (!entry) return null;

  const content = (
    <>
      <Info
        className="h-3.5 w-3.5 shrink-0 mt-px"
        strokeWidth={2}
        aria-hidden="true"
      />
      <span>{entry.text}</span>
    </>
  );

  const base = "flex items-start gap-1.5 text-xs leading-snug text-text-secondary";

  if (learnMoreSlug) {
    return (
      <button
        type="button"
        onClick={() => openLearn(learnMoreSlug)}
        className={cn(
          base,
          "text-left cursor-pointer transition-colors motion-reduce:transition-none",
          "hover:text-text-primary",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-text-link focus-visible:ring-offset-1 rounded-sm",
          className
        )}
      >
        {content}
      </button>
    );
  }

  return <p className={cn(base, className)}>{content}</p>;
}
