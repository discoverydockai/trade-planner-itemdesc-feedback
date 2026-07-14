"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { MultiCommodityResult } from "@/lib/types";
import type { CommodityView } from "@/components/playground/tweaks-panel";
import { CommodityViewSummary } from "./commodity-view-summary";
import { CommodityViewTable } from "./commodity-view-table";

interface MultiCommodityPanelProps {
  result: MultiCommodityResult;
  view: CommodityView;
}

export function MultiCommodityPanel({ result, view }: MultiCommodityPanelProps) {
  const [expanded, setExpanded] = useState<Set<number>>(
    () => new Set(result.items[0] ? [result.items[0].id] : [])
  );

  const toggle = (id: number) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <Card className="bg-gray-1 border-transparent shadow-sm">
      <CardHeader>
        <CardTitle>Costs</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {view === "dense-table" ? (
          <CommodityViewTable
            items={result.items}
            totals={result.totals}
            documents={result.documents}
            vatRate={result.vatRate}
          />
        ) : (
          <CommodityViewSummary
            items={result.items}
            totals={result.totals}
            documents={result.documents}
            vatRate={result.vatRate}
            expanded={expanded}
            onToggle={toggle}
          />
        )}

        <p className="text-xs text-text-muted">
          Estimates based on general tariff schedules. Consult a licensed customs broker for precise calculations.
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Button
            variant="orange"
            className="h-11 px-6 font-bold uppercase tracking-wide"
          >
            Create shipment
          </Button>
          <Button
            variant="orange-outline"
            className="h-11 px-5 font-bold uppercase tracking-wide"
          >
            Rates &amp; Delivery Times
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
