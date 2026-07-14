"use client";

import { Sparkles, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { countries } from "@/lib/countries";
import type { EstimateItem } from "@/lib/types";

const FIELD_LABEL = "text-sm font-medium text-text-primary mb-1.5 block";
const UNITS = [
  "EACH",
  "PAIR",
  "SET",
  "DOZEN",
  "BOX",
  "CARTON",
  "KILOGRAM",
  "GRAM",
  "LITRE",
  "METRE",
];

interface ProductFieldsProps {
  item: EstimateItem;
  onChange: (patch: Partial<EstimateItem>) => void;
  currencySymbol: string;
  hsLoading: boolean;
  onSuggestHs: (opts?: { force?: boolean }) => void;
}

export function ProductFields({
  item,
  onChange,
  currencySymbol,
  hsLoading,
  onSuggestHs,
}: ProductFieldsProps) {
  return (
    <div className="space-y-5">
      {/* Product name */}
      <div>
        <label htmlFor="productName" className={FIELD_LABEL}>
          Product name
        </label>
        <Input
          id="productName"
          value={item.productName}
          onChange={(e) => onChange({ productName: e.target.value })}
          onBlur={() => onSuggestHs()}
          placeholder="e.g. Red wine (750 ml bottles)"
        />
      </div>

      {/* HS code with AI suggest */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label htmlFor="hsCode" className="text-sm font-medium text-text-primary">
            Harmonized code (HS)
          </label>
          <button
            type="button"
            onClick={() => onSuggestHs({ force: true })}
            disabled={!item.productName.trim() || hsLoading}
            className="inline-flex items-center gap-1 text-sm font-medium text-fedex-purple hover:underline disabled:opacity-40 disabled:no-underline"
          >
            {hsLoading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            {hsLoading ? "Classifying…" : "Suggest"}
          </button>
        </div>
        <Input
          id="hsCode"
          value={item.hsCode}
          onChange={(e) => onChange({ hsCode: e.target.value })}
          placeholder="e.g. 2204.21"
          className="font-mono"
        />
        {item.description && item.hsCode && (
          <div className="mt-2 rounded-md border border-fedex-teal bg-fedex-teal-light p-3">
            <p className="text-sm text-text-secondary leading-snug">
              {item.description}
            </p>
          </div>
        )}
      </div>

      {/* Value + Country of origin */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="customsValue" className={FIELD_LABEL}>
            Customs value
          </label>
          <div className="relative">
            <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm text-text-muted">
              {currencySymbol}
            </span>
            <Input
              id="customsValue"
              type="number"
              inputMode="decimal"
              min={0}
              value={item.customsValue || ""}
              onChange={(e) =>
                onChange({ customsValue: Number(e.target.value) || 0 })
              }
              placeholder="0"
              className="pl-9"
            />
          </div>
        </div>
        <div>
          <label className={FIELD_LABEL}>Country of origin</label>
          <Select
            value={item.countryOfOrigin}
            onValueChange={(v) => onChange({ countryOfOrigin: v })}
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

      {/* Quantity + Unit of measure */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="quantity" className={FIELD_LABEL}>
            Quantity
          </label>
          <Input
            id="quantity"
            type="number"
            inputMode="numeric"
            min={1}
            value={item.quantity || ""}
            onChange={(e) => onChange({ quantity: Number(e.target.value) || 0 })}
            placeholder="1"
          />
        </div>
        <div>
          <label className={FIELD_LABEL}>Unit of measure</label>
          <Select
            value={item.unitOfMeasure}
            onValueChange={(v) => onChange({ unitOfMeasure: v })}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select unit" />
            </SelectTrigger>
            <SelectContent>
              {UNITS.map((u) => (
                <SelectItem key={u} value={u}>
                  {u.charAt(0) + u.slice(1).toLowerCase()}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Free trade agreement */}
      <label className="flex items-start gap-3 rounded-md border border-surface-border bg-white p-3 cursor-pointer">
        <input
          type="checkbox"
          checked={!!item.ftaApplicable}
          onChange={(e) => onChange({ ftaApplicable: e.target.checked })}
          className="mt-0.5 h-4 w-4 accent-fedex-purple"
        />
        <span>
          <span className="block text-sm font-medium text-text-primary">
            Free trade agreement applies
          </span>
          <span className="block text-xs text-text-secondary">
            Request preferential duty treatment. You may need origin
            documentation to qualify.
          </span>
        </span>
      </label>
    </div>
  );
}
