"use client";

import { AlertTriangle, MessageSquare } from "lucide-react";
import type { DescribeResponse, DescriptionStatus } from "@/lib/types";

interface DescriptionFeedbackProps {
  result: DescribeResponse | null;
  // True while a newer validation is in flight; dims the (stale) card.
  validating?: boolean;
}

// Older responses (Claude / cached) carry only `strength`; map it onto the
// Zonos status buckets so the card still renders sensibly.
export function deriveStatus(result: DescribeResponse): DescriptionStatus {
  if (result.status) return result.status;
  switch (result.strength) {
    case "strong":
      return "READY";
    case "ok":
      return "INCOMPLETE";
    default:
      return "UNRECOGNIZABLE";
  }
}

// missingAttributes should arrive as a parsed array, but tolerate the raw
// Zonos shapes too (null or one comma-separated phrase).
function normalizeMissing(value: unknown): string[] {
  if (!value) return [];
  const parts = Array.isArray(value)
    ? value
    : typeof value === "string"
      ? value.split(",")
      : [];
  return parts
    .map((s) => String(s).trim())
    .filter(Boolean);
}

/**
 * Description-quality feedback card, shown directly under the Item description
 * field. Driven by Zonos customsDescriptionValidate: blocking red card for
 * UNRECOGNIZABLE, subtle amber nudge for INCOMPLETE, nothing for READY.
 */
export function DescriptionFeedback({
  result,
  validating = false,
}: DescriptionFeedbackProps) {
  if (!result) return null;
  const status = deriveStatus(result);
  if (status === "READY") return null;

  // Dim wrapper vs. animated card are SEPARATE elements on purpose: the card's
  // `animate-fade-in` uses `forwards`, which pins its own opacity to 1 and would
  // override an opacity-60 on the same node. So the (never-animated) wrapper
  // owns the dim, and the inner card owns the fade. The `key` on the card
  // remounts it when the message changes, re-firing the fade.
  const dimWrapper = `mt-4 transition-opacity ${validating ? "opacity-60" : ""}`;

  if (status === "UNRECOGNIZABLE") {
    return (
      <div className={dimWrapper}>
        <div
          key="unrecognizable"
          className="flex items-start gap-3 border border-confidence-weak bg-confidence-weak-bg p-3 animate-fade-in"
        >
          <AlertTriangle
            aria-hidden="true"
            className="h-4 w-4 shrink-0 mt-0.5 text-confidence-weak"
          />
          <p className="text-sm text-text-primary">
            We couldn&apos;t recognize a product from this description. Describe
            what the item is, what it&apos;s made of, and its intended use.
          </p>
        </div>
      </div>
    );
  }

  // INCOMPLETE — only worth showing when we can name what's missing.
  const missing = normalizeMissing(result.missingAttributes);
  if (missing.length === 0) return null;

  return (
    <div className={dimWrapper}>
      <div
        key={"incomplete:" + missing.join("|")}
        className="flex items-start gap-3 border border-confidence-ok bg-confidence-ok-bg p-3 animate-fade-in"
      >
        {/* Icon and text stay dark — amber-on-amber isn't readable. */}
        <MessageSquare
          aria-hidden="true"
          className="h-4 w-4 shrink-0 mt-0.5 text-text-primary"
        />
        <div className="text-sm text-text-primary">
          <p className="text-[11px] font-bold uppercase tracking-wider">
            Item description needs improvement
          </p>
          <p className="mt-1">
            Please add{" "}
            {missing.map((attr, i) => (
              <span key={attr}>
                {i > 0 && (i === missing.length - 1 ? " and " : ", ")}
                <span className="font-semibold">{attr}</span>
              </span>
            ))}{" "}
            to increase confidence for your harmonized code
          </p>
        </div>
      </div>
    </div>
  );
}
