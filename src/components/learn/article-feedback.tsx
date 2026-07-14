"use client";

import * as React from "react";
import { ThumbsUp, ThumbsDown } from "lucide-react";
import { Button } from "@/components/ui/button";

/** "Was this helpful?" footer. Visual only — no backend logging. */
export function ArticleFeedback() {
  const [submitted, setSubmitted] = React.useState(false);

  if (submitted) {
    return (
      <p className="mt-6 border-t border-surface-border pt-4 text-xs text-text-secondary">
        Thanks for the feedback.
      </p>
    );
  }

  return (
    <div className="mt-6 flex items-center gap-3 border-t border-surface-border pt-4">
      <p className="text-xs text-text-secondary">Was this helpful?</p>
      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8 text-text-secondary hover:text-confidence-strong"
        aria-label="This article was helpful"
        onClick={() => setSubmitted(true)}
      >
        <ThumbsUp className="h-4 w-4" aria-hidden="true" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8 text-text-secondary hover:text-confidence-weak"
        aria-label="This article was not helpful"
        onClick={() => setSubmitted(true)}
      >
        <ThumbsDown className="h-4 w-4" aria-hidden="true" />
      </Button>
    </div>
  );
}
