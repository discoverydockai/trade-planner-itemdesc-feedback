"use client";

import { useState } from "react";
import { Calculator, ArrowRight, AlertCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BreakdownSheet } from "@/components/playground/breakdown-sheet";
import { getEffectiveRateDisplay } from "@/lib/duties-format";
import { bucketFeesForPrd, formatMoney } from "@/lib/estimate-format";
import { track } from "@/lib/track";
import type { DutiesResponse, EstimateItem, EstimateShipment } from "@/lib/types";

interface EstimateResultProps {
  result: DutiesResponse | null;
  loading: boolean;
  error: string | null;
  shipment: EstimateShipment;
  item: EstimateItem;
}

function sourceBadge(source: string | undefined) {
  if (source === "zonos") return "Live estimate";
  if (source === "estimate") return "Demo estimate";
  if (source === "claude") return "Estimated by Claude";
  return null;
}

function TotalRow({
  label,
  amount,
  currency,
  strong,
  muted,
}: {
  label: string;
  amount: number;
  currency: string;
  strong?: boolean;
  muted?: boolean;
}) {
  return (
    <div
      className={`flex justify-between text-sm ${
        strong ? "font-semibold text-text-primary" : ""
      }`}
    >
      <span className={muted ? "text-text-muted" : "text-text-secondary"}>
        {label}
      </span>
      <span className="text-text-primary tabular-nums">
        {formatMoney(amount, currency)}
      </span>
    </div>
  );
}

function LoadingState() {
  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-surface-border bg-white p-5 space-y-3">
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-12 w-32" />
      </div>
      <div className="rounded-lg border border-surface-border bg-white p-5 space-y-3">
        <Skeleton className="h-3 w-32" />
        {[1, 2, 3, 4, 5].map((i) => (
          <Skeleton key={i} className="h-4 w-full" />
        ))}
        <Skeleton className="h-px w-full" />
        <Skeleton className="h-5 w-full" />
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12">
      <div className="h-16 w-16 rounded-full bg-gray-2 flex items-center justify-center mb-4">
        <Calculator className="h-8 w-8 text-text-muted" strokeWidth={1.5} />
      </div>
      <p className="text-base font-semibold text-text-primary mb-1">
        Your duty &amp; tax estimate will appear here
      </p>
      <p className="text-sm text-text-secondary max-w-xs">
        Enter your shipment and product details, then calculate to see the full
        landed cost breakdown.
      </p>
    </div>
  );
}

export function EstimateResult({
  result,
  loading,
  error,
  shipment,
  item,
}: EstimateResultProps) {
  const [breakdownOpen, setBreakdownOpen] = useState(false);
  const currency = shipment.currency || "USD";

  let body: React.ReactNode;
  if (loading) {
    body = <LoadingState />;
  } else if (error) {
    body = (
      <div className="rounded-lg border border-confidence-weak/30 bg-confidence-weak/5 p-4 flex items-start gap-3">
        <AlertCircle className="h-5 w-5 text-confidence-weak shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-semibold text-text-primary">
            Couldn&apos;t calculate the estimate
          </p>
          <p className="text-sm text-text-secondary mt-0.5">{error}</p>
        </div>
      </div>
    );
  } else if (!result) {
    body = <EmptyState />;
  } else {
    const totals = result.breakdown
      ? bucketFeesForPrd(result.breakdown, currency)
      : null;

    body = (
      <div className="space-y-6">
        {/* Duty rate */}
        <div className="rounded-lg border border-surface-border bg-white p-5 animate-fade-in-up">
          <p className="text-xs font-semibold uppercase tracking-wider text-text-secondary mb-2">
            Effective duty rate
          </p>
          <p className="text-5xl font-light text-text-primary">
            {getEffectiveRateDisplay(result)}
          </p>
        </div>

        {/* Totals (PRD Step 3) */}
        <div className="rounded-lg border border-surface-border bg-white p-5 animate-fade-in-up">
          <p className="text-xs font-semibold uppercase tracking-wider text-text-secondary mb-3">
            Totals
          </p>
          <div className="space-y-2">
            {totals ? (
              <>
                <TotalRow label="Goods value" amount={totals.items} currency={currency} />
                <TotalRow label="Shipping" amount={totals.shipping} currency={currency} />
                <TotalRow label="Duty" amount={totals.duty} currency={currency} />
                <TotalRow label="Tax" amount={totals.tax} currency={currency} />
                <TotalRow label="Country fees" amount={totals.countryFees} currency={currency} />
                <TotalRow label="Carrier fees" amount={totals.carrierFees} currency={currency} />
              </>
            ) : (
              (result.costBreakdown ?? []).map((row, i) => (
                <TotalRow key={i} label={row.label} amount={row.amount} currency={currency} />
              ))
            )}
          </div>
          <Separator className="my-3" />
          <div className="flex justify-between text-base font-semibold">
            <span className="text-text-primary">Landed cost</span>
            <span className="text-text-primary tabular-nums">
              {formatMoney(result.landedCost, currency)}
            </span>
          </div>

          {result.breakdown && (
            <button
              type="button"
              onClick={() => setBreakdownOpen(true)}
              className="mt-3 text-sm text-text-link hover:underline flex items-center gap-1 group"
            >
              View detailed breakdown (duty / tax / fee)
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </button>
          )}
        </div>

        {/* Disclaimer */}
        {result.disclaimer && (
          <p className="text-xs text-text-muted animate-fade-in-up">
            {result.disclaimer}
          </p>
        )}

        {/* Shipment + product summary */}
        <div className="rounded-lg bg-fedex-purple-light p-4 animate-fade-in-up">
          <p className="text-xs font-semibold uppercase tracking-wider text-fedex-purple mb-2">
            Summary
          </p>
          <dl className="space-y-1.5 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-text-secondary">Route</dt>
              <dd className="text-text-primary text-right">
                {shipment.origin} → {shipment.destination}
              </dd>
            </div>
            {shipment.shipmentDate && (
              <div className="flex justify-between gap-4">
                <dt className="text-text-secondary">Ship date</dt>
                <dd className="text-text-primary text-right">{shipment.shipmentDate}</dd>
              </div>
            )}
            <div className="flex justify-between gap-4">
              <dt className="text-text-secondary">Product</dt>
              <dd className="text-text-primary text-right">{item.productName}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-text-secondary">HS code</dt>
              <dd className="text-text-primary text-right font-mono">{item.hsCode}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-text-secondary">Quantity</dt>
              <dd className="text-text-primary text-right">
                {item.quantity} {item.unitOfMeasure.toLowerCase()}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-text-secondary">Customs value</dt>
              <dd className="text-text-primary text-right">
                {formatMoney(item.customsValue, currency)}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-text-secondary">Country of origin</dt>
              <dd className="text-text-primary text-right">{item.countryOfOrigin}</dd>
            </div>
            {item.ftaApplicable && (
              <div className="flex justify-between gap-4">
                <dt className="text-text-secondary">Trade agreement</dt>
                <dd className="text-text-primary text-right">Preferential requested</dd>
              </div>
            )}
          </dl>
        </div>

        {/* CTAs */}
        <div className="space-y-3">
          <Button
            variant="orange"
            className="w-full h-12 font-bold uppercase tracking-wide"
            onClick={() => track("create_shipment_click", { from: "estimate" })}
          >
            Create shipment
          </Button>
          <Button
            variant="orange-outline"
            className="w-full h-12 font-bold uppercase tracking-wide"
          >
            Rates &amp; Delivery Times
          </Button>
        </div>
      </div>
    );
  }

  return (
    <Card className="bg-gray-1 border-transparent shadow-sm">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Duty &amp; tax</CardTitle>
          {result?.breakdown && (
            <Badge variant="blue" className="text-[10px] uppercase tracking-wider">
              {sourceBadge(result.breakdown.source)}
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent>{body}</CardContent>

      {result?.breakdown && (
        <BreakdownSheet
          open={breakdownOpen}
          onOpenChange={setBreakdownOpen}
          breakdown={result.breakdown}
        />
      )}
    </Card>
  );
}
