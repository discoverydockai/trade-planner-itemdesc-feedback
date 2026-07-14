"use client";

import { useState } from "react";
import { ArrowRight, ArrowDown, FileText, Hash, Package } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useLearn } from "@/lib/learn-context";
import { cn } from "@/lib/utils";
import type { Provider } from "@/lib/providers/types";

interface HSChainExplainerProps {
  description: string;
  hsCode?: string;
  hsDescription?: string;
  loading: boolean;
  hasDuties: boolean;
  documentCount?: number;
  provider: Provider;
}

type StepId = "description" | "hscode" | "outcome";

/** Connector between chain steps — horizontal on desktop, vertical on mobile. */
function Arrow() {
  return (
    <span
      className="flex items-center justify-center text-text-muted"
      aria-hidden="true"
    >
      <ArrowRight className="hidden h-4 w-4 md:block" strokeWidth={2} />
      <ArrowDown className="h-4 w-4 md:hidden" strokeWidth={2} />
    </span>
  );
}

/** A single clickable chain step. Defined at module scope so it is not
 *  remounted on every parent render. */
function ChainStep({
  isOpen,
  onToggle,
  icon,
  label,
  children,
}: {
  isOpen: boolean;
  onToggle: () => void;
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={isOpen}
      className={cn(
        "flex-1 border bg-surface-secondary p-3 text-left transition-colors",
        isOpen
          ? "border-text-link bg-white"
          : "border-surface-border hover:border-text-link"
      )}
    >
      <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-text-muted">
        {icon}
        {label}
      </span>
      <span className="mt-1 block text-sm text-text-primary">{children}</span>
    </button>
  );
}

/**
 * Causal-chain explainer shown above the results:
 *   [ Your description ] -> [ HS code ] -> [ Duties & documents ]
 * Each step expands a short plain-language explanation; the HS code step links
 * into the Learn drawer (Bundle 1).
 */
export function HSChainExplainer({
  description,
  hsCode,
  hsDescription,
  loading,
  hasDuties,
  documentCount,
  provider,
}: HSChainExplainerProps) {
  const { openLearn } = useLearn();
  const [expanded, setExpanded] = useState<StepId | null>(null);

  const outcomeLabel =
    provider === "zonos" ? "Duties & taxes" : "Duties & documents";

  const toggle = (id: StepId) =>
    setExpanded((cur) => (cur === id ? null : id));

  const explanations: Record<StepId, React.ReactNode> = {
    description: (
      <p>
        This is the product description you entered. We read it to identify
        exactly what you&apos;re shipping — the more specific it is, the more
        accurate everything downstream becomes.
      </p>
    ),
    hscode: (
      <div className="space-y-1.5">
        <p>
          Your description was matched to this Harmonized System (HS) code — the
          classification customs authorities use to decide what duties and rules
          apply{hsDescription ? `: ${hsDescription}.` : "."}
        </p>
        <button
          type="button"
          onClick={() => openLearn("hs-code")}
          className="font-semibold text-text-link hover:text-[#005f8f]"
        >
          Learn more about HS codes
        </button>
      </div>
    ),
    outcome: (
      <p>
        The HS code drives the {hasDuties ? "" : "estimated "}duty rate customs
        will charge
        {provider === "zonos"
          ? " and the taxes applied to your shipment."
          : documentCount
            ? ` and the ${documentCount} document${documentCount === 1 ? "" : "s"} your shipment needs.`
            : " and which documents your shipment needs."}
      </p>
    ),
  };

  return (
    <div className="border border-surface-border bg-white p-3 sm:p-4">
      <div className="flex flex-col gap-2 md:flex-row md:items-stretch">
        <ChainStep
          isOpen={expanded === "description"}
          onToggle={() => toggle("description")}
          icon={<FileText className="h-3.5 w-3.5" strokeWidth={2} />}
          label="You described"
        >
          <span className="block truncate">
            {description || "Your product"}
          </span>
        </ChainStep>

        <Arrow />

        <ChainStep
          isOpen={expanded === "hscode"}
          onToggle={() => toggle("hscode")}
          icon={<Hash className="h-3.5 w-3.5" strokeWidth={2} />}
          label="HS code"
        >
          {loading ? (
            <Skeleton className="h-5 w-24" />
          ) : (
            <span
              key={hsCode || "pending"}
              className="block animate-fade-in-up font-mono"
            >
              {hsCode || "Pending…"}
            </span>
          )}
        </ChainStep>

        <Arrow />

        <ChainStep
          isOpen={expanded === "outcome"}
          onToggle={() => toggle("outcome")}
          icon={<Package className="h-3.5 w-3.5" strokeWidth={2} />}
          label="Result"
        >
          <span className="block">{outcomeLabel}</span>
        </ChainStep>
      </div>

      {expanded && (
        <div className="mt-2 border border-surface-border bg-surface-secondary p-3 text-sm leading-relaxed text-text-secondary animate-fade-in-up">
          {explanations[expanded]}
        </div>
      )}
    </div>
  );
}
