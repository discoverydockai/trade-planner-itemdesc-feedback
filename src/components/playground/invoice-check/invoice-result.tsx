"use client";

import { useMemo, useState } from "react";
import { ScanLine } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { InvoiceAssessmentKey, InvoiceCheckResponse } from "@/lib/types";
import { computeInvoiceScore } from "@/lib/invoice-scoring";
import { InvoiceScore } from "./invoice-score";
import { InvoiceIssues } from "./invoice-issues";
import { InvoiceExtracted } from "./invoice-extracted";
import { AnnotatedOverlay } from "./annotated-overlay";

interface InvoiceResultProps {
  result: InvoiceCheckResponse;
  file: File | null;
  onCheckAnother: () => void;
}

export function InvoiceResult({ result, file, onCheckAnother }: InvoiceResultProps) {
  const [overlayOpen, setOverlayOpen] = useState(false);

  // Hooks must run unconditionally — compute even when unreadable, then bail.
  const assessment =
    result.unreadable ? null : result.assessment;

  const hasIssues = useMemo(() => {
    if (!assessment) return false;
    return (Object.keys(assessment) as InvoiceAssessmentKey[]).some(
      (k) => assessment[k]?.status !== "good"
    );
  }, [assessment]);

  if (result.unreadable) {
    return (
      <div className="border border-surface-border bg-white p-6">
        <h2 className="text-base font-semibold text-text-primary">
          We couldn&apos;t read this as a commercial invoice
        </h2>
        <p className="mt-2 text-sm text-text-secondary">{result.message}</p>
        <div className="mt-4">
          <Button onClick={onCheckAnother}>Try another file</Button>
        </div>
      </div>
    );
  }

  const { score, verdict } = computeInvoiceScore(result.assessment);

  return (
    <>
      <div className="space-y-6">
        <InvoiceScore score={score} verdict={verdict} />
        <InvoiceIssues
          assessment={result.assessment}
          issuesSummary={result.issuesSummary}
        />
        <InvoiceExtracted extracted={result.extracted} />

        <div className="flex flex-wrap items-center justify-end gap-3">
          {file && hasIssues && (
            <>
              {/* Desktop-only annotated overlay entry */}
              <Button
                variant="secondary"
                onClick={() => setOverlayOpen(true)}
                className="hidden md:inline-flex"
              >
                <ScanLine className="mr-2 h-4 w-4" aria-hidden="true" />
                View annotated invoice
              </Button>
              <p className="md:hidden text-xs text-text-muted">
                Annotated view available on desktop.
              </p>
            </>
          )}
          <Button variant="secondary" onClick={onCheckAnother}>
            Check another invoice
          </Button>
        </div>
      </div>

      {file && hasIssues && (
        <AnnotatedOverlay
          open={overlayOpen}
          onClose={() => setOverlayOpen(false)}
          file={file}
          assessment={result.assessment}
          issuesSummary={result.issuesSummary}
        />
      )}
    </>
  );
}
