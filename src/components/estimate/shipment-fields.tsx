"use client";

import { useState } from "react";
import { ChevronDown, Plus } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { countries } from "@/lib/countries";
import { currencies, currencyByCode } from "@/lib/currencies";
import type { EstimateShipment } from "@/lib/types";

const FIELD_LABEL = "text-sm font-medium text-text-primary mb-1.5 block";
interface ShipmentFieldsProps {
  shipment: EstimateShipment;
  onChange: (patch: Partial<EstimateShipment>) => void;
}

function ChargeInput({
  id,
  label,
  symbol,
  value,
  onChange,
}: {
  id: string;
  label: string;
  symbol: string;
  value: number | undefined;
  onChange: (v: number | undefined) => void;
}) {
  return (
    <div>
      <label htmlFor={id} className={FIELD_LABEL}>
        {label}
      </label>
      <div className="relative">
        <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm text-text-muted">
          {symbol}
        </span>
        <Input
          id={id}
          type="number"
          inputMode="decimal"
          min={0}
          value={value ?? ""}
          onChange={(e) =>
            onChange(e.target.value === "" ? undefined : Number(e.target.value))
          }
          placeholder="0"
          className="pl-9"
        />
      </div>
    </div>
  );
}

export function ShipmentFields({ shipment, onChange }: ShipmentFieldsProps) {
  const [chargesOpen, setChargesOpen] = useState(false);
  const symbol = currencyByCode(shipment.currency)?.symbol ?? "$";

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className={FIELD_LABEL}>Origin country</label>
          <Select
            value={shipment.origin}
            onValueChange={(v) => onChange({ origin: v })}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select country" />
            </SelectTrigger>
            <SelectContent>
              {countries.map((c) => (
                <SelectItem key={c.code} value={c.name}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <label className={FIELD_LABEL}>Destination country</label>
          <Select
            value={shipment.destination}
            onValueChange={(v) => onChange({ destination: v })}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select country" />
            </SelectTrigger>
            <SelectContent>
              {countries.map((c) => (
                <SelectItem key={c.code} value={c.name}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className={FIELD_LABEL}>Currency</label>
          <Select
            value={shipment.currency}
            onValueChange={(v) => onChange({ currency: v })}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select currency" />
            </SelectTrigger>
            <SelectContent>
              {currencies.map((c) => (
                <SelectItem key={c.code} value={c.code}>
                  {c.code} — {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <label htmlFor="shipmentDate" className={FIELD_LABEL}>
            Shipment date
          </label>
          <Input
            id="shipmentDate"
            type="date"
            value={shipment.shipmentDate ?? ""}
            onChange={(e) =>
              onChange({ shipmentDate: e.target.value || undefined })
            }
          />
        </div>
      </div>

      <Collapsible open={chargesOpen} onOpenChange={setChargesOpen}>
        <CollapsibleTrigger className="flex w-full items-center justify-between text-sm font-medium text-text-link hover:underline">
          <span className="inline-flex items-center gap-1.5">
            <Plus className="h-4 w-4" />
            Additional charges (optional)
          </span>
          <ChevronDown
            className={`h-4 w-4 transition-transform ${chargesOpen ? "rotate-180" : ""}`}
          />
        </CollapsibleTrigger>
        <CollapsibleContent className="pt-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <ChargeInput
              id="shippingCharges"
              label="Shipping"
              symbol={symbol}
              value={shipment.shippingCharges}
              onChange={(v) => onChange({ shippingCharges: v })}
            />
            <ChargeInput
              id="insuranceCharges"
              label="Insurance"
              symbol={symbol}
              value={shipment.insuranceCharges}
              onChange={(v) => onChange({ insuranceCharges: v })}
            />
            <ChargeInput
              id="brokerageCharges"
              label="Brokerage"
              symbol={symbol}
              value={shipment.brokerageCharges}
              onChange={(v) => onChange({ brokerageCharges: v })}
            />
          </div>
          <p className="mt-2 text-xs text-text-muted">
            Leave blank to let us estimate shipping and clearance fees.
          </p>
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
}
