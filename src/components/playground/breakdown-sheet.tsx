"use client";

import { Info } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";
import { GlossaryTerm } from "@/components/learn/glossary-term";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { DutiesBreakdown, DutiesLineItem } from "@/lib/types";

interface BreakdownSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  breakdown: DutiesBreakdown;
}

function formatCurrency(amount: number, currency: string = "USD") {
  const symbol = currency === "USD" ? "$" : `${currency} `;
  return `${symbol}${amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

// Pretty-print a fee type enum into a human-readable group label.
// e.g. "CURRENCY_CONVERSION_FEE" -> "Currency conversion fee"
function prettyType(type?: string | null): string {
  if (!type) return "Other";
  return type
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/\b\w/, (c) => c.toUpperCase());
}

// Decide whether a line item has enough extra detail to warrant the
// info-icon tooltip. A formula that just restates the amount (e.g.
// "$2.69 USD" for a $2.69 fee) adds no value, so we skip it.
function hasTooltipDetail(item: DutiesLineItem): boolean {
  const hasFormula =
    !!item.formula && item.formula.trim() !== formatCurrency(item.amount, item.currency);
  const hasDescription =
    !!item.description && item.description !== item.label;
  return hasFormula || hasDescription;
}

function LineItem({ item }: { item: DutiesLineItem }) {
  const showInfo = hasTooltipDetail(item);

  return (
    <div className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
      <p className="text-sm text-text-primary leading-snug flex-1 min-w-0">
        {item.label}
      </p>
      <div className="flex items-center gap-1.5 shrink-0">
        <p className="text-sm text-text-primary tabular-nums">
          {formatCurrency(item.amount, item.currency)}
        </p>
        {showInfo && (
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                className="text-text-muted hover:text-text-secondary transition-colors"
                aria-label="View calculation detail"
              >
                <Info className="h-3.5 w-3.5" />
              </button>
            </TooltipTrigger>
            <TooltipContent className="max-w-xs">
              {item.formula && <p>{item.formula}</p>}
              {item.description && item.description !== item.label && (
                <p className="font-mono text-[10px] opacity-75 mt-1">
                  {item.description}
                </p>
              )}
            </TooltipContent>
          </Tooltip>
        )}
      </div>
    </div>
  );
}

function Section({
  title,
  items,
  subtotal,
}: {
  title: string;
  items: DutiesLineItem[];
  subtotal: number;
}) {
  if (items.length === 0) return null;
  const currency = items[0]?.currency;
  return (
    <div className="rounded-lg border border-surface-border bg-white p-4">
      <p className="text-xs font-semibold uppercase tracking-wider text-text-secondary mb-2">
        {title}
      </p>
      <div className="divide-y divide-surface-border">
        {items.map((item, i) => (
          <LineItem key={i} item={item} />
        ))}
      </div>
      <Separator className="my-3" />
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-text-primary">
          {title} total
        </p>
        <p className="text-sm font-semibold text-text-primary tabular-nums">
          {formatCurrency(subtotal, currency)}
        </p>
      </div>
    </div>
  );
}

function GroupedFeesSection({
  fees,
  subtotal,
}: {
  fees: DutiesLineItem[];
  subtotal: number;
}) {
  if (fees.length === 0) return null;
  const currency = fees[0]?.currency;

  // Group fees by type
  const groups = new Map<string, DutiesLineItem[]>();
  for (const fee of fees) {
    const key = prettyType(fee.type);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(fee);
  }

  return (
    <div className="rounded-lg border border-surface-border bg-white p-4">
      <p className="text-xs font-semibold uppercase tracking-wider text-text-secondary mb-2">
        Fees
      </p>
      <div className="divide-y divide-surface-border">
        {Array.from(groups.entries()).map(([groupName, items]) => (
          <div key={groupName} className="py-2 first:pt-0 last:pb-0">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-text-muted mb-1">
              {groupName}
            </p>
            <div className="divide-y divide-surface-border">
              {items.map((item, i) => (
                <LineItem key={i} item={item} />
              ))}
            </div>
          </div>
        ))}
      </div>
      <Separator className="my-3" />
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-text-primary">Fees total</p>
        <p className="text-sm font-semibold text-text-primary tabular-nums">
          {formatCurrency(subtotal, currency)}
        </p>
      </div>
    </div>
  );
}

export function BreakdownSheet({
  open,
  onOpenChange,
  breakdown,
}: BreakdownSheetProps) {
  const { duties, taxes, fees, subtotals, source } = breakdown;
  const currency = duties[0]?.currency || taxes[0]?.currency || fees[0]?.currency || "USD";

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="overflow-y-auto p-0">
        <TooltipProvider delayDuration={150}>
          <SheetHeader>
            <SheetTitle className="pr-10">Detailed cost breakdown</SheetTitle>
          </SheetHeader>

          <div className="flex-1 overflow-y-auto p-6 space-y-5">
            {/* Summary card — line items at top, total at the bottom */}
            <div className="rounded-lg bg-fedex-purple-light p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-fedex-purple mb-3">
                Summary
              </p>
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-text-secondary">Item value</span>
                  <span className="text-text-primary tabular-nums">
                    {formatCurrency(subtotals.items, currency)}
                  </span>
                </div>
                {subtotals.shipping > 0 && (
                  <div className="flex justify-between">
                    <span className="text-text-secondary">Shipping (estimated)</span>
                    <span className="text-text-primary tabular-nums">
                      {formatCurrency(subtotals.shipping, currency)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-text-secondary">
                    <GlossaryTerm id="duty-rate">Duties</GlossaryTerm>
                  </span>
                  <span className="text-text-primary tabular-nums">
                    {formatCurrency(subtotals.duties, currency)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-secondary">Taxes</span>
                  <span className="text-text-primary tabular-nums">
                    {formatCurrency(subtotals.taxes, currency)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-secondary">Fees</span>
                  <span className="text-text-primary tabular-nums">
                    {formatCurrency(subtotals.fees, currency)}
                  </span>
                </div>
              </div>
              <Separator className="my-3 bg-fedex-purple/20" />
              <div className="flex justify-between text-sm font-semibold">
                <span className="text-text-primary">
                  <GlossaryTerm id="landed-cost">Landed cost</GlossaryTerm>
                </span>
                <span className="text-text-primary tabular-nums">
                  {formatCurrency(subtotals.landedCostTotal, currency)}
                </span>
              </div>
            </div>

            {/* Duties section (subtotal at bottom — matches summary pattern) */}
            <Section title="Duties" items={duties} subtotal={subtotals.duties} />

            {/* Taxes section */}
            <Section title="Taxes" items={taxes} subtotal={subtotals.taxes} />

            {/* Fees section (grouped by type) */}
            <GroupedFeesSection fees={fees} subtotal={subtotals.fees} />

            {/* Footer disclaimer */}
            <p className="text-[11px] text-text-muted leading-relaxed pt-2">
              {source === "zonos"
                ? "Duties and taxes are calculated from live tariff data. Shipping cost is an estimate."
                : source === "claude"
                  ? "Estimated by Claude based on general tariff schedules."
                  : "Demo estimate based on standard tariff assumptions — not a live customs quote."}
            </p>
          </div>
        </TooltipProvider>
      </SheetContent>
    </Sheet>
  );
}
