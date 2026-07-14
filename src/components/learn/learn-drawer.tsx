"use client";

import * as React from "react";
import { GraduationCap } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";
import { glossary } from "@/content/glossary";
import { learnArticles } from "@/content/learn/registry";
import { LearnArticle } from "@/components/learn/learn-article";
import { useLearn } from "@/lib/learn-context";
import { cn } from "@/lib/utils";

/**
 * Right-edge slide-over with the educational glossary. Opened from inline
 * "Learn more" links, the header button, or any future entry point via
 * useLearn(). A mini-TOC switches articles; the active article scrolls into
 * view. Built on the shadcn Sheet so the playground stays mounted underneath.
 */
export function LearnDrawer() {
  const { open, activeSlug, openLearn, closeLearn } = useLearn();
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const articleRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!open) return;
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const behavior: ScrollBehavior = reduced ? "auto" : "smooth";

    const frame = requestAnimationFrame(() => {
      if (activeSlug && articleRef.current) {
        articleRef.current.scrollIntoView({ block: "start", behavior });
      } else if (scrollRef.current) {
        scrollRef.current.scrollTo({ top: 0, behavior });
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [open, activeSlug]);

  const hasArticle = activeSlug ? Boolean(learnArticles[activeSlug]) : false;

  return (
    <Sheet open={open} onOpenChange={(next) => !next && closeLearn()}>
      <SheetContent
        side="right"
        className="w-full p-0 sm:max-w-[480px] flex flex-col"
      >
        <SheetHeader className="flex-shrink-0">
          <SheetTitle className="flex items-center gap-2">
            <GraduationCap
              className="h-5 w-5 text-fedex-purple"
              strokeWidth={1.75}
            />
            Learn the basics
          </SheetTitle>
          <SheetDescription>
            Plain-language explanations of the international shipping terms used
            in this playground.
          </SheetDescription>
        </SheetHeader>

        <div ref={scrollRef} className="flex-1 overflow-y-auto px-6 py-4">
          {/* Mini table of contents */}
          <nav aria-label="Learn topics" className="flex flex-wrap gap-1.5">
            {glossary.map((entry) => {
              const isActive = entry.learnMoreSlug === activeSlug;
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => openLearn(entry.learnMoreSlug)}
                  aria-current={isActive ? "true" : undefined}
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                    isActive
                      ? "border-fedex-purple bg-fedex-purple text-white"
                      : "border-surface-border text-text-secondary hover:border-fedex-purple hover:text-fedex-purple"
                  )}
                >
                  {entry.term}
                </button>
              );
            })}
          </nav>

          <Separator className="my-4" />

          {hasArticle && activeSlug ? (
            <LearnArticle slug={activeSlug} articleRef={articleRef} />
          ) : (
            <div className="animate-fade-in-up">
              <p className="text-sm leading-relaxed text-text-secondary">
                International shipping has its own vocabulary. Pick a topic above
                to learn what each term means and why it affects your shipment —
                or look for the dotted underlines throughout the playground and
                hover any term for a quick definition.
              </p>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
