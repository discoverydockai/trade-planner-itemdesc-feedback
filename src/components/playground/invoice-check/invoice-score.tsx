"use client";

import { Progress } from "@/components/ui/progress";

interface InvoiceScoreProps {
  score: number;
  verdict: string;
}

function bandClass(score: number): string {
  if (score >= 85) return "bg-confidence-strong";
  if (score >= 60) return "bg-confidence-ok";
  return "bg-confidence-weak";
}

export function InvoiceScore({ score, verdict }: InvoiceScoreProps) {
  return (
    <section
      aria-labelledby="invoice-score-heading"
      className="border border-surface-border bg-surface-secondary p-6"
    >
      <h2
        id="invoice-score-heading"
        className="text-xs font-semibold uppercase tracking-wider text-text-muted"
      >
        Invoice health score
      </h2>
      <div className="mt-2 flex items-baseline gap-2">
        <span className="text-5xl font-light text-text-primary">{score}</span>
        <span className="text-lg text-text-secondary">/ 100</span>
      </div>
      <Progress
        value={score}
        className="mt-4 bg-white"
        indicatorClassName={bandClass(score)}
        aria-label={`Invoice health score ${score} out of 100`}
      />
      <p className="mt-3 text-sm text-text-primary">{verdict}</p>
    </section>
  );
}
