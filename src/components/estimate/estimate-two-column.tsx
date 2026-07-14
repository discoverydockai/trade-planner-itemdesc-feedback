"use client";

import { Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { currencyByCode } from "@/lib/currencies";
import { ShipmentFields } from "./shipment-fields";
import { ProductFields } from "./product-fields";
import { EstimateResult } from "./estimate-result";
import type { UseEstimate } from "./use-estimate";

export function EstimateTwoColumn({ est }: { est: UseEstimate }) {
  const symbol = currencyByCode(est.shipment.currency)?.symbol ?? "$";

  return (
    <div className="flex flex-col lg:flex-row gap-6 items-start">
      {/* Inputs */}
      <div className="flex-1 w-full space-y-6">
        <Card className="bg-gray-1 border-transparent shadow-sm">
          <CardHeader>
            <CardTitle>1. Shipment information</CardTitle>
          </CardHeader>
          <CardContent>
            <ShipmentFields shipment={est.shipment} onChange={est.updateShipment} />
          </CardContent>
        </Card>

        <Card className="bg-gray-1 border-transparent shadow-sm">
          <CardHeader>
            <CardTitle>2. Product information</CardTitle>
          </CardHeader>
          <CardContent>
            <ProductFields
              item={est.item}
              onChange={est.updateItem}
              currencySymbol={symbol}
              hsLoading={est.hsLoading}
              onSuggestHs={est.suggestHs}
            />
          </CardContent>
        </Card>

        <Button
          variant="orange"
          className="w-full h-12 font-bold uppercase tracking-wide"
          disabled={!est.canCalculate}
          onClick={est.calculate}
        >
          {est.loading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Calculating…
            </>
          ) : (
            "Calculate duty & tax"
          )}
        </Button>
      </div>

      {/* Result */}
      <div className="w-full lg:w-[26rem] lg:sticky lg:top-4 shrink-0">
        <EstimateResult
          result={est.result}
          loading={est.loading}
          error={est.error}
          shipment={est.shipment}
          item={est.item}
        />
      </div>
    </div>
  );
}
