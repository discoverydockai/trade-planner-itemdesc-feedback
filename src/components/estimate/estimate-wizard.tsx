"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight, Loader2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { currencyByCode } from "@/lib/currencies";
import { ShipmentFields } from "./shipment-fields";
import { ProductFields } from "./product-fields";
import { EstimateResult } from "./estimate-result";
import type { UseEstimate } from "./use-estimate";

type StepId = "shipment" | "product" | "result";
const STEPS: StepId[] = ["shipment", "product", "result"];

const TITLES: Record<StepId, string> = {
  shipment: "Shipment information",
  product: "Product information",
  result: "Your duty & tax estimate",
};

export function EstimateWizard({ est }: { est: UseEstimate }) {
  const [step, setStep] = useState<StepId>("shipment");
  const [showError, setShowError] = useState(false);
  const symbol = currencyByCode(est.shipment.currency)?.symbol ?? "$";

  const idx = STEPS.indexOf(step);

  const stepValid =
    step === "shipment"
      ? est.shipmentReady
      : step === "product"
        ? est.productReady
        : true;

  const advance = () => {
    if (!stepValid) {
      setShowError(true);
      return;
    }
    setShowError(false);
    if (step === "product") {
      est.calculate();
      setStep("result");
    } else if (step === "shipment") {
      setStep("product");
    }
  };

  const goBack = () => {
    setShowError(false);
    if (idx > 0) setStep(STEPS[idx - 1]);
  };

  return (
    <div className="max-w-2xl mx-auto">
      <p className="text-xs font-semibold uppercase tracking-wider text-text-muted mb-3">
        Step {idx + 1} of {STEPS.length}
      </p>
      <h2 className="text-2xl md:text-3xl font-light text-text-primary mb-6">
        {TITLES[step]}
      </h2>

      {step === "result" ? (
        <EstimateResult
          result={est.result}
          loading={est.loading}
          error={est.error}
          shipment={est.shipment}
          item={est.item}
        />
      ) : (
        <Card className="bg-gray-1 border-transparent shadow-sm">
          <CardContent className="pt-6">
            {step === "shipment" && (
              <ShipmentFields shipment={est.shipment} onChange={est.updateShipment} />
            )}
            {step === "product" && (
              <ProductFields
                item={est.item}
                onChange={est.updateItem}
                currencySymbol={symbol}
                hsLoading={est.hsLoading}
                onSuggestHs={est.suggestHs}
              />
            )}
            {showError && !stepValid && (
              <p role="alert" className="mt-4 text-sm text-confidence-weak">
                Please complete all fields to continue.
              </p>
            )}
          </CardContent>
        </Card>
      )}

      {/* Controls */}
      <div className="mt-8 flex items-center justify-between">
        {idx > 0 ? (
          <button
            type="button"
            onClick={goBack}
            className="inline-flex items-center gap-1 text-sm text-text-secondary hover:text-text-primary transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>
        ) : (
          <span />
        )}

        {step === "result" ? (
          <Button
            variant="orange-outline"
            onClick={() => est.calculate()}
            disabled={est.loading || !est.canCalculate}
          >
            {est.loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Recalculating…
              </>
            ) : (
              "Recalculate"
            )}
          </Button>
        ) : (
          <Button variant="orange" onClick={advance}>
            {step === "product" ? "Calculate" : "Next"}
            <ArrowRight className="ml-1 h-4 w-4" />
          </Button>
        )}
      </div>
    </div>
  );
}
