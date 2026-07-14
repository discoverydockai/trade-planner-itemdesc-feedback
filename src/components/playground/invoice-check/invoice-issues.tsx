"use client";

import { useState } from "react";
import { ChevronDown, AlertTriangle, CheckCircle2 } from "lucide-react";
import {
  Collapsible,
  CollapsibleTrigger,
  CollapsibleContent,
} from "@/components/ui/collapsible";
import {
  FIELD_LABELS,
  FIELD_WEIGHTS,
} from "@/lib/invoice-scoring";
import type {
  InvoiceAssessment,
  InvoiceAssessmentKey,
  InvoiceCheckSuccess,
} from "@/lib/types";

interface InvoiceIssuesProps {
  assessment: InvoiceAssessment;
  issuesSummary: InvoiceCheckSuccess["issuesSummary"];
}

const ALL_KEYS = Object.keys(FIELD_WEIGHTS) as InvoiceAssessmentKey[];

export function InvoiceIssues({ assessment, issuesSummary }: InvoiceIssuesProps) {
  const [open, setOpen] = useState(false);

  const problems = ALL_KEYS.filter((k) => {
    const s = assessment[k]?.status;
    return s === "missing" || s === "weak";
  }).sort((a, b) => {
    const order = { missing: 0, weak: 1, good: 2 } as const;
    return order[assessment[a].status] - order[assessment[b].status];
  });

  const good = ALL_KEYS.filter((k) => assessment[k]?.status === "good");

  const suggestionFor = (key: InvoiceAssessmentKey): string | undefined =>
    issuesSummary?.find((s) => s.field === key)?.suggestion;

  return (
    <section aria-labelledby="invoice-issues-heading" className="border border-surface-border bg-white p-6">
      <h2 id="invoice-issues-heading" className="text-sm font-medium uppercase tracking-wide text-text-secondary">
        Feedback
      </h2>

      {problems.length === 0 ? (
        <p className="mt-3 text-sm text-text-primary">
          Nothing flagged. All required fields look adequate.
        </p>
      ) : (
        <>
          <h3 className="mt-3 text-base font-semibold text-text-primary">
            Needs attention ({problems.length})
          </h3>
          <ul className="mt-3 divide-y divide-surface-border border-t border-surface-border">
            {problems.map((key) => {
              const a = assessment[key];
              const suggestion = suggestionFor(key);
              const isMissing = a.status === "missing";
              return (
                <li key={key} className="py-3">
                  <div className="flex items-start gap-3">
                    <AlertTriangle
                      className={`mt-0.5 h-4 w-4 flex-shrink-0 ${
                        isMissing ? "text-confidence-weak" : "text-confidence-ok"
                      }`}
                      aria-hidden="true"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-baseline gap-x-2">
                        <span className="text-sm font-medium text-text-primary">
                          {FIELD_LABELS[key]}
                        </span>
                        <span
                          className={`text-xs uppercase tracking-wide ${
                            isMissing ? "text-confidence-weak" : "text-confidence-ok"
                          }`}
                        >
                          {isMissing ? "Missing" : "Weak"}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-text-secondary">{a.reason}</p>
                      {suggestion && (
                        <p className="mt-1 text-sm text-text-primary">
                          <span className="font-medium">Suggestion: </span>
                          {suggestion}
                        </p>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}

      {good.length > 0 && (
        <Collapsible open={open} onOpenChange={setOpen} className="mt-5">
          <CollapsibleTrigger className="flex items-center gap-1.5 text-sm font-medium text-text-link hover:underline">
            <ChevronDown
              className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`}
              aria-hidden="true"
            />
            Looks good ({good.length})
          </CollapsibleTrigger>
          <CollapsibleContent>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {good.map((key) => (
                <li key={key} className="flex items-start gap-2 text-sm text-text-secondary">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-confidence-strong" aria-hidden="true" />
                  <span>{FIELD_LABELS[key]}</span>
                </li>
              ))}
            </ul>
          </CollapsibleContent>
        </Collapsible>
      )}
    </section>
  );
}
