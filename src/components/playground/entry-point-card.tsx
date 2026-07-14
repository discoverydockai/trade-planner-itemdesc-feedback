"use client";

import { Button } from "@/components/ui/button";

interface EntryPointCardProps {
  onStartWalkthrough: () => void;
  onWatchIntro: () => void;
  onStartInvoiceCheck: () => void;
}

const CARD_CLASSES =
  "flex h-full flex-col border border-surface-border bg-surface-secondary p-5 text-center animate-fade-in-up motion-reduce:animate-none";

/**
 * Empty-state row of two equal sibling cards offering the playground's secondary
 * entry points: the guided walkthrough and the invoice check. The primary path is
 * still the orange Search above; these are intentionally quieter (blue outline
 * pill buttons, soft grey card background).
 */
export function EntryPointCard({
  onStartWalkthrough,
  onWatchIntro,
  onStartInvoiceCheck,
}: EntryPointCardProps) {
  return (
    <div className="mx-auto mt-6 max-w-3xl px-4 sm:px-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* Card A — guided walkthrough */}
        <div className={CARD_CLASSES}>
          <h2 className="text-base font-semibold text-text-primary">
            New to international shipping?
          </h2>
          <p className="mt-1.5 text-sm text-text-secondary">
            Answer three quick questions and we&apos;ll walk you through it.
          </p>
          <div className="mt-auto pt-4">
            <Button
              variant="secondary"
              onClick={onStartWalkthrough}
              className="w-full sm:w-auto"
            >
              Show me how
            </Button>
            <div className="mt-3">
              <button
                type="button"
                onClick={onWatchIntro}
                className="text-sm text-text-link transition-colors hover:text-[#005f8f] hover:underline"
              >
                Or watch a 60-second intro
              </button>
            </div>
          </div>
        </div>

        {/* Card B — invoice check */}
        <div className={CARD_CLASSES}>
          <h2 className="text-base font-semibold text-text-primary">
            Already have an invoice?
          </h2>
          <p className="mt-1.5 text-sm text-text-secondary">
            Upload it and we&apos;ll check it&apos;s ready for customs.
          </p>
          <div className="mt-auto pt-4">
            <Button
              variant="secondary"
              onClick={onStartInvoiceCheck}
              className="w-full sm:w-auto"
            >
              Check my invoice
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
