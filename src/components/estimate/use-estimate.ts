"use client";

import { useCallback, useState } from "react";
import { inferOriginCountryName } from "@/lib/locale";
import { guessHsCode } from "@/lib/estimate-format";
import { track } from "@/lib/track";
import type {
  ClassifyResponse,
  DutiesResponse,
  EstimateItem,
  EstimateRequest,
  EstimateShipment,
} from "@/lib/types";

export type EstimateLayout = "two-column" | "wizard" | "stacked";

export interface UseEstimate {
  shipment: EstimateShipment;
  updateShipment: (patch: Partial<EstimateShipment>) => void;
  item: EstimateItem;
  updateItem: (patch: Partial<EstimateItem>) => void;
  result: DutiesResponse | null;
  loading: boolean;
  error: string | null;
  hsLoading: boolean;
  suggestHs: (opts?: { force?: boolean }) => void;
  shipmentReady: boolean;
  productReady: boolean;
  canCalculate: boolean;
  calculate: () => Promise<void>;
}

const initialShipment = (): EstimateShipment => ({
  origin: inferOriginCountryName() ?? "Netherlands",
  destination: "United States",
  currency: "USD",
  shipmentDate: undefined,
  shippingCharges: undefined,
  insuranceCharges: undefined,
  brokerageCharges: undefined,
});

const initialItem = (): EstimateItem => ({
  productName: "",
  description: "",
  hsCode: "",
  customsValue: 0,
  countryOfOrigin: "",
  quantity: 1,
  unitOfMeasure: "EACH",
  ftaApplicable: false,
});

export function useEstimate(): UseEstimate {
  const [shipment, setShipment] = useState<EstimateShipment>(initialShipment);
  const [item, setItem] = useState<EstimateItem>(initialItem);
  const [result, setResult] = useState<DutiesResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hsLoading, setHsLoading] = useState(false);

  const updateShipment = useCallback((patch: Partial<EstimateShipment>) => {
    setShipment((s) => ({ ...s, ...patch }));
  }, []);

  const updateItem = useCallback((patch: Partial<EstimateItem>) => {
    setItem((it) => ({ ...it, ...patch }));
  }, []);

  // Best-effort HS classification. Live classify (Zonos) takes precedence;
  // falls back to an offline keyword guess when the API is unavailable (e.g.
  // local dev without keys). Only fills an empty field unless `force` is set.
  const suggestHs = useCallback(
    async (opts?: { force?: boolean }) => {
      const name = item.productName.trim();
      if (!name) return;
      if (item.hsCode.trim() && !opts?.force) return;

      setHsLoading(true);
      try {
        const r = await fetch("/api/classify?provider=zonos", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            description: name,
            countryOfOrigin: item.countryOfOrigin || undefined,
          }),
        });
        if (r.ok) {
          const data = (await r.json()) as ClassifyResponse;
          if (data?.hsCode) {
            setItem((it) => ({
              ...it,
              hsCode: data.hsCode,
              description: it.description || data.hsDescription || name,
            }));
            return;
          }
        }
        throw new Error("classify unavailable");
      } catch {
        const guess = guessHsCode(name);
        if (guess) {
          setItem((it) => ({
            ...it,
            hsCode: guess.hsCode,
            description: it.description || guess.hsDescription,
          }));
        }
      } finally {
        setHsLoading(false);
      }
    },
    [item.productName, item.hsCode, item.countryOfOrigin]
  );

  const shipmentReady = Boolean(
    shipment.origin && shipment.destination && shipment.currency
  );
  const productReady = Boolean(
    item.productName.trim() &&
      item.customsValue > 0 &&
      item.countryOfOrigin &&
      item.hsCode.trim() &&
      item.quantity > 0
  );
  const canCalculate = shipmentReady && productReady && !loading;

  const calculate = useCallback(async () => {
    setLoading(true);
    setError(null);
    const payload: EstimateRequest = { shipment, items: [item] };
    track("estimate_calculate", {
      origin: shipment.origin,
      destination: shipment.destination,
      hsCode: item.hsCode,
    });
    try {
      const r = await fetch("/api/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!r.ok) {
        let msg = `Estimate failed (${r.status})`;
        try {
          const errBody = (await r.json()) as { error?: string };
          if (errBody?.error) msg = errBody.error;
        } catch {
          /* keep default */
        }
        throw new Error(msg);
      }
      const data = (await r.json()) as DutiesResponse;
      setResult(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to calculate estimate");
    } finally {
      setLoading(false);
    }
  }, [shipment, item]);

  return {
    shipment,
    updateShipment,
    item,
    updateItem,
    result,
    loading,
    error,
    hsLoading,
    suggestHs,
    shipmentReady,
    productReady,
    canCalculate,
    calculate,
  };
}
