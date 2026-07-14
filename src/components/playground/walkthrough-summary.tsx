"use client";

interface WalkthroughSummaryProps {
  description: string;
  from: string;
  to: string;
  value: number;
  /** Focuses the main search input so the user can revise their answers. */
  onEdit: () => void;
}

function formatValue(value: number) {
  return `$${value.toLocaleString("en-US")}`;
}

/** Slim context line shown above results for walkthrough-originated searches. */
export function WalkthroughSummary({
  description,
  from,
  to,
  value,
  onEdit,
}: WalkthroughSummaryProps) {
  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 pt-6">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-text-secondary">
        <span>
          You&apos;re shipping{" "}
          <span className="font-medium text-text-primary">{description}</span>{" "}
          from <span className="font-medium text-text-primary">{from}</span> to{" "}
          <span className="font-medium text-text-primary">{to}</span>, worth{" "}
          <span className="font-medium text-text-primary">{formatValue(value)}</span>.
        </span>
        <button
          type="button"
          onClick={onEdit}
          className="text-text-link transition-colors hover:underline"
        >
          Edit
        </button>
      </div>
    </div>
  );
}
