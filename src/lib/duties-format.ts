import type { DutiesResponse } from "@/lib/types";

export function formatCurrency(amount: number) {
  return `$${amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/**
 * Effective duty rate as a single percentage string. For the Zonos breakdown
 * we recompute (duties + taxes) / item value × 100. For Claude (no breakdown)
 * we fall back to the pre-formatted `dutyRate` string the prompt returns.
 */
export function getEffectiveRateDisplay(duties: DutiesResponse): string {
  const b = duties.breakdown;
  if (b && b.subtotals.items > 0) {
    const pct = ((b.subtotals.duties + b.subtotals.taxes) / b.subtotals.items) * 100;
    return `${pct.toFixed(1)}%`;
  }
  return duties.dutyRate;
}

/**
 * Cost breakdown rows for the results UI. For Zonos (breakdown present) we
 * roll up to subtotals; for Claude we use the line-by-line `costBreakdown`.
 */
export function getCostBreakdownRows(
  duties: DutiesResponse
): { label: string; amount: number }[] {
  const b = duties.breakdown;
  if (!b) {
    return duties.costBreakdown ?? [];
  }
  const rows: { label: string; amount: number }[] = [];
  rows.push({ label: "Item value", amount: b.subtotals.items });
  if (b.subtotals.shipping > 0) {
    rows.push({ label: "Shipping (estimated)", amount: b.subtotals.shipping });
  }
  if (b.subtotals.duties > 0) {
    rows.push({ label: "Duties", amount: b.subtotals.duties });
  }
  if (b.subtotals.taxes > 0) {
    rows.push({ label: "Taxes", amount: b.subtotals.taxes });
  }
  if (b.subtotals.fees > 0) {
    rows.push({ label: "Fees", amount: b.subtotals.fees });
  }
  return rows;
}
