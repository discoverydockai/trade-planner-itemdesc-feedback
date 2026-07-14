"use client";

import { HelpCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useLearn } from "@/lib/learn-context";
import { cn } from "@/lib/utils";

interface WhyButtonProps {
  /** Learn drawer article slug to open on click. */
  learnMoreSlug: string;
  /** Topic name used in the aria-label, e.g. "HS code". */
  topic: string;
  className?: string;
}

/**
 * Small "Why am I seeing this?" icon-button for a result block header.
 * Opens the Learn drawer at the matching article.
 */
export function WhyButton({ learnMoreSlug, topic, className }: WhyButtonProps) {
  const { openLearn } = useLearn();

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => openLearn(learnMoreSlug)}
            aria-label={`Learn why this ${topic} is shown`}
            className={cn(
              "h-8 w-8 shrink-0 text-text-secondary hover:text-text-primary",
              className
            )}
          >
            <HelpCircle className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>Why am I seeing this?</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
