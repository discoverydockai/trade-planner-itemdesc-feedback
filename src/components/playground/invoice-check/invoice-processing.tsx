"use client";

import { useEffect, useState } from "react";
import {
  Check,
  FileText,
  ListChecks,
  Package,
  Hash,
  Globe2,
  DollarSign,
  ShieldCheck,
} from "lucide-react";

interface Step {
  label: string;
  Icon: typeof FileText;
}

const STEPS: Step[] = [
  { label: "Reading the file", Icon: FileText },
  { label: "Extracting line items", Icon: ListChecks },
  { label: "Checking item descriptions", Icon: Package },
  { label: "Checking harmonised codes", Icon: Hash },
  { label: "Checking country of origin", Icon: Globe2 },
  { label: "Checking declared values", Icon: DollarSign },
  { label: "Scoring overall readiness", Icon: ShieldCheck },
];

const STEP_INTERVAL_MS = 1200;

export function InvoiceProcessing() {
  // Advance through STEPS on a fixed cadence; hold on the last step until
  // the parent unmounts us (when the API call resolves).
  const [active, setActive] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setActive((prev) => Math.min(prev + 1, STEPS.length - 1));
    }, STEP_INTERVAL_MS);
    return () => clearInterval(id);
  }, []);

  return (
    <div
      className="border border-surface-border bg-surface-secondary p-8 sm:p-10"
      role="status"
      aria-live="polite"
    >
      <p className="text-base font-medium text-text-primary text-center">
        Reading your invoice…
      </p>
      <p className="mt-1 text-sm text-text-secondary text-center">
        We&apos;re extracting fields and checking how customs-ready it is.
      </p>

      <ol className="mt-8 mx-auto max-w-md space-y-2.5">
        {STEPS.map((step, i) => {
          const status =
            i < active ? "done" : i === active ? "active" : "pending";
          const Icon = step.Icon;
          return (
            <li
              key={step.label}
              className={`flex items-center gap-3 rounded-md px-3 py-2 transition-colors ${
                status === "active" ? "bg-white" : "bg-transparent"
              }`}
            >
              <span
                className={`flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full ${
                  status === "done"
                    ? "bg-confidence-strong text-white"
                    : status === "active"
                    ? "bg-fedex-purple text-white animate-pulse motion-reduce:animate-none"
                    : "bg-white text-text-muted border border-surface-border"
                }`}
                aria-hidden="true"
              >
                {status === "done" ? (
                  <Check className="h-4 w-4" strokeWidth={2.5} />
                ) : (
                  <Icon className="h-3.5 w-3.5" strokeWidth={2} />
                )}
              </span>
              <span
                className={`text-sm ${
                  status === "pending"
                    ? "text-text-muted"
                    : status === "active"
                    ? "text-text-primary font-medium"
                    : "text-text-secondary"
                }`}
              >
                {step.label}
              </span>
              {status === "active" && (
                <span className="sr-only">In progress</span>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
