"use client";

import { useState } from "react";
import { Info, Loader2, Plus, Sparkles, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { GlossaryTerm } from "@/components/learn/glossary-term";
import { InlineMicroExplanation } from "@/components/learn/inline-micro-explanation";
import {
  DescriptionFeedback,
  deriveStatus,
} from "@/components/playground/description-feedback";
import { countries } from "@/lib/countries";
import type {
  ClassifyResponse,
  DescribeResponse,
  InvoiceLineItem,
} from "@/lib/types";

const MAX_COMMODITIES = 10;

interface ExtraCommodity {
  description: string;
  value: string;
  countryOfOrigin: string;
}

const blankExtra: ExtraCommodity = {
  description: "",
  value: "",
  countryOfOrigin: "",
};

interface InputPanelProps {
  productDescription: string;
  onProductChange: (value: string) => void;
  onProductBlur: () => void;
  origin: string;
  onOriginChange: (value: string) => void;
  destination: string;
  onDestinationChange: (value: string) => void;
  value: number;
  onValueChange: (value: number) => void;
  onValueBlur: () => void;
  countryOfOrigin: string;
  onCountryOfOriginChange: (value: string) => void;
  classification: ClassifyResponse | null;
  classificationLoading: boolean;
  descriptionStrength: DescribeResponse | null;
  descriptionValidating: boolean;
  valueAutoFilled?: boolean;
  countryAutoFilled?: boolean;
  onAddCommodities?: (lines: InvoiceLineItem[]) => void;
}

const FIELD_LABEL = "text-sm font-medium text-text-primary mb-1.5 block";

// "AI estimated" sparkle badge shown on auto-filled field labels.
function AiEstimatedBadge() {
  return (
    <span className="inline-flex items-center gap-1 text-sm font-medium text-fedex-purple">
      <Sparkles className="h-3.5 w-3.5" />
      AI estimated
    </span>
  );
}

export function InputPanel({
  productDescription,
  onProductChange,
  onProductBlur,
  origin,
  onOriginChange,
  destination,
  onDestinationChange,
  value,
  onValueChange,
  onValueBlur,
  countryOfOrigin,
  onCountryOfOriginChange,
  classification,
  classificationLoading,
  descriptionStrength,
  descriptionValidating,
  valueAutoFilled,
  countryAutoFilled,
  onAddCommodities,
}: InputPanelProps) {
  const descriptionUnrecognizable =
    !!descriptionStrength &&
    deriveStatus(descriptionStrength) === "UNRECOGNIZABLE";
  const [extras, setExtras] = useState<ExtraCommodity[]>([]);

  const addRow = () => {
    setExtras((rows) => {
      if (rows.length + 1 >= MAX_COMMODITIES) return rows;
      return [...rows, { ...blankExtra }];
    });
  };
  const removeRow = (idx: number) =>
    setExtras((rows) => rows.filter((_, i) => i !== idx));
  const updateRow = (idx: number, patch: Partial<ExtraCommodity>) =>
    setExtras((rows) =>
      rows.map((r, i) => (i === idx ? { ...r, ...patch } : r))
    );

  const canSubmitMulti =
    extras.length > 0 &&
    productDescription.trim().length > 0 &&
    extras.every((r) => r.description.trim().length > 0);

  const submitMulti = () => {
    if (!onAddCommodities || !canSubmitMulti) return;
    const head: InvoiceLineItem = {
      description: productDescription.trim(),
      unitValue: value || undefined,
      countryOfOrigin: countryOfOrigin || undefined,
    };
    const tail: InvoiceLineItem[] = extras.map((r) => ({
      description: r.description.trim(),
      unitValue: r.value ? Number(r.value) : undefined,
      countryOfOrigin: r.countryOfOrigin || undefined,
    }));
    onAddCommodities([head, ...tail]);
    setExtras([]);
  };

  return (
    <Card className="bg-gray-1 border-transparent shadow-sm">
      <CardHeader>
        <CardTitle>Refine your estimate</CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        {/* Item description */}
        <div>
          <label className={FIELD_LABEL}>Item description</label>
          <div className="relative">
            <Input
              value={productDescription}
              onChange={(e) => onProductChange(e.target.value)}
              onBlur={onProductBlur}
              placeholder="e.g. Red wine (750 ml bottles)"
              className={descriptionValidating ? "pr-11" : undefined}
            />
            {descriptionValidating && (
              <>
                <Loader2
                  aria-hidden="true"
                  className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-fedex-purple"
                />
                <span role="status" aria-live="polite" className="sr-only">
                  Checking your description…
                </span>
              </>
            )}
          </div>
          {/* Zonos customsDescriptionValidate feedback. While a re-validation
              is in flight the previous card stays visible but dims (see the
              spinner above), then re-fades when the missing attributes change. */}
          <DescriptionFeedback
            result={descriptionStrength}
            validating={descriptionValidating}
          />
        </div>

        {/* HS code */}
        <div>
          <label className={FIELD_LABEL}>
            <GlossaryTerm id="hs-code">Harmonized code</GlossaryTerm>
          </label>
          {classificationLoading ? (
            <Skeleton className="h-20 w-full rounded-lg" />
          ) : descriptionUnrecognizable ? (
            /* Description failed validation — an HS code (stale or not) would
               be misleading, so show the add-more-detail state instead. */
            <div className="flex items-start gap-3 rounded-lg border border-surface-border bg-white p-4">
              <Info
                aria-hidden="true"
                className="h-4 w-4 shrink-0 mt-0.5 text-text-link"
              />
              <div>
                <p className="text-sm font-medium text-text-primary">
                  Can&apos;t determine a harmonized code
                </p>
                <p className="text-sm text-text-secondary">
                  Add more detail above
                </p>
              </div>
            </div>
          ) : classification ? (
            <>
              <div className="rounded-lg border border-fedex-teal bg-fedex-teal-light p-4 animate-fade-in-up">
                <p className="text-sm font-medium text-text-link">
                  {classification.hsCode}
                </p>
                <p className="mt-1 text-sm text-text-primary">
                  {classification.hsDescription}
                </p>
                {classification.estimatedShipmentCount && (
                  <p className="text-xs text-text-secondary pt-2 mt-2 border-t border-fedex-teal/50">
                    <span className="font-semibold text-text-primary">
                      {classification.estimatedShipmentCount.toLocaleString()}
                    </span>{" "}
                    shipments in this category handled by FedEx
                  </p>
                )}
              </div>
              <InlineMicroExplanation
                topicId="hs-code"
                learnMoreSlug="hs-code"
                className="mt-2"
              />
            </>
          ) : (
            <div className="rounded-lg border border-surface-border bg-white p-4">
              <p className="text-sm text-text-muted">Classified automatically</p>
            </div>
          )}
        </div>

        {/* From / To */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={FIELD_LABEL}>Shipped from</label>
            <Select value={origin} onValueChange={onOriginChange}>
              <SelectTrigger>
                <SelectValue />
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
            <label className={FIELD_LABEL}>Ship to</label>
            <Select value={destination} onValueChange={onDestinationChange}>
              <SelectTrigger>
                <SelectValue />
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

        {/* Value (USD) */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-sm font-medium text-text-primary">
              Value (USD)
            </label>
            {valueAutoFilled && <AiEstimatedBadge />}
          </div>
          <Input
            type="number"
            value={value || ""}
            onChange={(e) => onValueChange(Number(e.target.value))}
            onBlur={onValueBlur}
            placeholder="Estimated value"
          />
        </div>

        {/* Country of origin */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-sm font-medium text-text-primary">
              <GlossaryTerm id="country-of-origin">Country of Origin</GlossaryTerm>
            </label>
            {countryAutoFilled && <AiEstimatedBadge />}
          </div>
          <Select
            value={countryOfOrigin || undefined}
            onValueChange={onCountryOfOriginChange}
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
          <InlineMicroExplanation
            topicId="country-of-origin"
            learnMoreSlug="country-of-origin"
            className="mt-1.5"
          />
        </div>

        {onAddCommodities && (
          <div className="pt-2 border-t border-surface-border space-y-3">
            {extras.length === 0 ? (
              <button
                type="button"
                onClick={addRow}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-text-link hover:underline"
              >
                <Plus className="h-4 w-4" strokeWidth={2} />
                Add commodity
              </button>
            ) : (
              <>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-text-secondary">
                  Additional commodities ({extras.length + 1} of {MAX_COMMODITIES})
                </p>
                <div className="space-y-3">
                  {extras.map((row, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg border border-surface-border bg-white p-3 space-y-2"
                    >
                      <div className="flex items-start gap-2">
                        <Input
                          value={row.description}
                          onChange={(e) =>
                            updateRow(idx, { description: e.target.value })
                          }
                          placeholder={`Item ${idx + 2} description`}
                          className="flex-1"
                        />
                        <button
                          type="button"
                          onClick={() => removeRow(idx)}
                          aria-label="Remove commodity"
                          className="h-9 w-9 flex items-center justify-center text-text-muted hover:text-text-primary"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <Input
                          type="number"
                          value={row.value}
                          onChange={(e) =>
                            updateRow(idx, { value: e.target.value })
                          }
                          placeholder="Value (USD)"
                        />
                        <Select
                          value={row.countryOfOrigin || undefined}
                          onValueChange={(v) =>
                            updateRow(idx, { countryOfOrigin: v })
                          }
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Country of origin" />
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
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={addRow}
                    disabled={extras.length + 1 >= MAX_COMMODITIES}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-text-link hover:underline disabled:text-text-muted disabled:hover:no-underline"
                  >
                    <Plus className="h-4 w-4" strokeWidth={2} />
                    Add another
                  </button>
                  <span className="text-xs text-text-secondary ml-auto">
                    Max 10 commodities
                  </span>
                </div>

                <Button
                  onClick={submitMulti}
                  disabled={!canSubmitMulti}
                  variant="orange"
                  className="w-full h-11 font-bold uppercase tracking-wide"
                >
                  Estimate all commodities
                </Button>
              </>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
