"use client";

import { ArrowDown, FileText, Sparkles } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { GlossaryTerm } from "@/components/learn/glossary-term";
import { Glossarize } from "@/components/learn/glossarize";
import { InlineMicroExplanation } from "@/components/learn/inline-micro-explanation";
import { WhyButton } from "@/components/learn/why-button";
import { countries } from "@/lib/countries";
import {
  formatCurrency,
  getEffectiveRateDisplay,
  getCostBreakdownRows,
} from "@/lib/duties-format";
import type {
  ClassifyResponse,
  DutiesResponse,
  DocumentsResponse,
} from "@/lib/types";
import type { Provider } from "@/lib/providers/types";

interface StackedViewProps {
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
  duties: DutiesResponse | null;
  dutiesLoading: boolean;
  documents: DocumentsResponse | null;
  documentsLoading: boolean;
  valueAutoFilled?: boolean;
  countryAutoFilled?: boolean;
  provider: Provider;
}

const FIELD_LABEL = "text-sm font-medium text-text-primary mb-1.5 block";

function AiEstimatedBadge() {
  return (
    <span className="inline-flex items-center gap-1 text-sm font-medium text-fedex-purple">
      <Sparkles className="h-3.5 w-3.5" />
      AI estimated
    </span>
  );
}

export function StackedView({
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
  duties,
  dutiesLoading,
  documents,
  documentsLoading,
  valueAutoFilled,
  countryAutoFilled,
  provider,
}: StackedViewProps) {
  const isZonos = provider === "zonos";
  const breakdownRows = duties ? getCostBreakdownRows(duties) : [];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-0 pb-12 animate-fade-in-up">
      <h2 className="mb-8 text-center text-2xl font-light text-text-primary">
        Result
      </h2>

      {/* Inputs section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
        {/* Left column */}
        <div className="space-y-5">
          <div>
            <label className={FIELD_LABEL}>Item description</label>
            <Input
              value={productDescription}
              onChange={(e) => onProductChange(e.target.value)}
              onBlur={onProductBlur}
              placeholder="e.g. Red wine (750 ml bottles)"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-sm font-medium text-text-primary">
                <GlossaryTerm id="hs-code">Harmonized code</GlossaryTerm>
              </label>
              <WhyButton learnMoreSlug="hs-code" topic="HS code" />
            </div>
            {classificationLoading ? (
              <Skeleton className="h-20 w-full rounded-lg" />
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
                <p className="text-sm text-text-muted">
                  Classified automatically
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Right column */}
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={FIELD_LABEL}>
                Shipped from
              </label>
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
              <label className={FIELD_LABEL}>
                Ship to
              </label>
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

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-sm font-medium text-text-primary">
                <GlossaryTerm id="country-of-origin">
                  Country of Origin
                </GlossaryTerm>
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
        </div>
      </div>

      {/* Arrow divider */}
      <div className="flex justify-center py-8" aria-hidden="true">
        <ArrowDown className="h-6 w-6 text-text-muted" strokeWidth={1.5} />
      </div>

      {/* Results section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
        {/* Cost breakdown */}
        <div className="rounded-lg border border-surface-border bg-white p-5">
          <h3 className="mb-3 text-lg font-semibold text-text-primary">
            Cost breakdown
          </h3>
          {dutiesLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-5 w-full" />
              <Skeleton className="h-px w-full" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-px w-full" />
              <Skeleton className="h-5 w-full" />
            </div>
          ) : duties ? (
            <div>
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-text-primary">
                  <GlossaryTerm id="duty-rate">Duty rate</GlossaryTerm>
                </span>
                <span className="text-xl font-light text-text-primary">
                  {getEffectiveRateDisplay(duties)}
                </span>
              </div>
              <Separator className="my-3" />
              <div className="space-y-2">
                {breakdownRows.map((item, i) => (
                  <div key={i} className="flex justify-between text-sm">
                    <span className="text-text-secondary">{item.label}</span>
                    <span className="text-text-primary">
                      {formatCurrency(item.amount)}
                    </span>
                  </div>
                ))}
              </div>
              <Separator className="my-3" />
              <div className="flex justify-between text-sm font-semibold">
                <span className="text-text-primary">Totals</span>
                <span className="text-text-primary">
                  {formatCurrency(duties.landedCost)}
                </span>
              </div>
            </div>
          ) : null}
        </div>

        {/* Recommended documents */}
        {!isZonos && (
          <div className="rounded-lg border border-surface-border bg-white p-5">
            <h3 className="mb-3 text-lg font-semibold text-text-primary">
              Recommended documents
            </h3>
            {documentsLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="space-y-2">
                    <Skeleton className="h-5 w-48" />
                    <Skeleton className="h-4 w-32" />
                  </div>
                ))}
              </div>
            ) : documents?.requiredDocuments?.length ? (
              <ul className="space-y-3">
                {documents.requiredDocuments.map((doc, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-3 animate-fade-in-up"
                    style={{ animationDelay: `${i * 75}ms` }}
                  >
                    <FileText
                      className="h-5 w-5 shrink-0 text-text-secondary mt-0.5"
                      strokeWidth={1.75}
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-text-primary">
                        <Glossarize text={doc.name} />
                      </p>
                      <button className="text-sm text-text-link underline hover:no-underline">
                        View requirements
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        )}
      </div>

      {/* CTAs */}
      <div className="mx-auto mt-10 flex max-w-sm flex-col gap-3">
        <Button
          variant="orange"
          className="h-12 w-full font-bold uppercase tracking-wide"
        >
          Create shipment
        </Button>
        <Button
          variant="orange-outline"
          className="h-12 w-full font-bold uppercase tracking-wide"
        >
          Rates &amp; Delivery Times
        </Button>
      </div>
    </div>
  );
}
