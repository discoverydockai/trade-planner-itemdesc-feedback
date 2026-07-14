"use client";

import * as React from "react";
import { ArrowRight, HelpCircle } from "lucide-react";
import {
  Popover,
  PopoverAnchor,
  PopoverContent,
} from "@/components/ui/popover";
import {
  findGlossaryEntry,
  getGlossaryEntry,
  type GlossaryEntry,
} from "@/content/glossary";
import { useLearn } from "@/lib/learn-context";
import { cn } from "@/lib/utils";

interface GlossaryTermProps {
  /** Explicit glossary entry id. Takes precedence over `term`. */
  id?: string;
  /** Look the entry up by term/alias text when `id` is omitted. */
  term?: string;
  /** Visible text. Falls back to the entry's canonical term. */
  children?: React.ReactNode;
  className?: string;
}

const HOVER_OPEN_DELAY = 250;
const HOVER_CLOSE_DELAY = 140;

/**
 * Inline term with a subtle dotted underline. Hover (fine pointers) peeks a
 * short definition; click/tap pins it open. The popover offers a "Learn more"
 * button that opens the Learn drawer at the matching article.
 */
export function GlossaryTerm({ id, term, children, className }: GlossaryTermProps) {
  const entry: GlossaryEntry | undefined = id
    ? getGlossaryEntry(id)
    : term
      ? findGlossaryEntry(term)
      : undefined;

  const { openLearn } = useLearn();

  const [open, setOpen] = React.useState(false);
  const [canHover, setCanHover] = React.useState(false);
  const pinnedRef = React.useRef(false);
  const openReasonRef = React.useRef<"hover" | "click">("click");
  const openTimer = React.useRef<ReturnType<typeof setTimeout>>();
  const closeTimer = React.useRef<ReturnType<typeof setTimeout>>();

  const reactId = React.useId();
  const descId = `glossary-desc-${reactId}`;

  React.useEffect(() => {
    setCanHover(window.matchMedia("(hover: hover)").matches);
  }, []);

  const clearTimers = React.useCallback(() => {
    if (openTimer.current) clearTimeout(openTimer.current);
    if (closeTimer.current) clearTimeout(closeTimer.current);
  }, []);

  React.useEffect(() => clearTimers, [clearTimers]);

  // If there is no matching glossary entry, render the text untouched.
  if (!entry) {
    return <>{children ?? term ?? null}</>;
  }

  const label = children ?? entry.term;

  function fullyClose() {
    clearTimers();
    pinnedRef.current = false;
    setOpen(false);
  }

  function handleOpenChange(next: boolean) {
    // Radix fires this for Esc and outside-click dismissal.
    if (!next) fullyClose();
  }

  function handleMouseEnter() {
    if (!canHover) return;
    clearTimers();
    if (open) return;
    openTimer.current = setTimeout(() => {
      openReasonRef.current = "hover";
      setOpen(true);
    }, HOVER_OPEN_DELAY);
  }

  function handleMouseLeave() {
    if (!canHover) return;
    if (openTimer.current) clearTimeout(openTimer.current);
    if (pinnedRef.current) return;
    closeTimer.current = setTimeout(() => setOpen(false), HOVER_CLOSE_DELAY);
  }

  function handleClick() {
    clearTimers();
    if (open && pinnedRef.current) {
      fullyClose();
      return;
    }
    openReasonRef.current = "click";
    pinnedRef.current = true;
    setOpen(true);
  }

  function handleLearnMore() {
    fullyClose();
    openLearn(entry!.learnMoreSlug);
  }

  return (
    <>
      <span id={descId} className="sr-only">
        {entry.shortDefinition}
      </span>
      <Popover open={open} onOpenChange={handleOpenChange}>
        <PopoverAnchor asChild>
          <button
            type="button"
            onClick={handleClick}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
            aria-describedby={descId}
            aria-expanded={open}
            title={`What is ${entry.term}?`}
            className={cn(
              "group/glossary inline-flex items-center gap-1 align-baseline rounded-sm",
              "cursor-help text-inherit underline decoration-dotted decoration-text-link/60 underline-offset-2",
              "transition-colors hover:text-text-link hover:decoration-text-link",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-text-link focus-visible:ring-offset-1",
              className
            )}
          >
            {label}
            <HelpCircle
              className="h-4 w-4 shrink-0 text-text-link transition-colors"
              strokeWidth={2}
              aria-hidden="true"
            />
          </button>
        </PopoverAnchor>
        <PopoverContent
          align="start"
          className="w-72 max-w-[calc(100vw-2rem)]"
          onOpenAutoFocus={(e) => {
            if (openReasonRef.current === "hover") e.preventDefault();
          }}
          onMouseEnter={() => {
            if (closeTimer.current) clearTimeout(closeTimer.current);
          }}
          onMouseLeave={() => {
            if (!canHover || pinnedRef.current) return;
            closeTimer.current = setTimeout(() => setOpen(false), HOVER_CLOSE_DELAY);
          }}
        >
          <p className="text-sm font-semibold text-text-primary">{entry.term}</p>
          <p className="mt-1 text-xs leading-relaxed text-text-secondary">
            {entry.shortDefinition}
          </p>
          <button
            type="button"
            onClick={handleLearnMore}
            className="mt-2.5 inline-flex items-center gap-1 text-sm font-semibold text-text-link hover:text-[#005f8f]"
          >
            Learn more
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </PopoverContent>
      </Popover>
    </>
  );
}
