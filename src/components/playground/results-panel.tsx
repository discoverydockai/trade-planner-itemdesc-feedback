"use client";

import { useState } from "react";
import {
  ThumbsUp,
  ThumbsDown,
  Package,
  Globe,
  ArrowRight,
  FileText,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { BreakdownSheet } from "@/components/playground/breakdown-sheet";
import { GreenlightCard } from "@/components/playground/greenlight-card";
import { GlossaryTerm } from "@/components/learn/glossary-term";
import { Glossarize } from "@/components/learn/glossarize";
import { InlineMicroExplanation } from "@/components/learn/inline-micro-explanation";
import { WhyButton } from "@/components/learn/why-button";
import {
  formatCurrency,
  getEffectiveRateDisplay,
  getCostBreakdownRows,
} from "@/lib/duties-format";
import type {
  DutiesResponse,
  DocumentsResponse,
  GreenlightResponse,
  DescriptionStatus,
} from "@/lib/types";
import type { Provider } from "@/lib/providers/types";

interface ResultsPanelProps {
  duties: DutiesResponse | null;
  dutiesLoading: boolean;
  documents: DocumentsResponse | null;
  documentsLoading: boolean;
  greenlight: GreenlightResponse | null;
  greenlightLoading: boolean;
  showGreenlight: boolean;
  provider: Provider;
  /** Zonos description-validation status; UNRECOGNIZABLE suppresses estimates. */
  descriptionStatus?: DescriptionStatus;
}

function DutyRateSkeleton() {
  return (
    <div className="rounded-lg border border-surface-border bg-white p-5 space-y-3">
      <Skeleton className="h-3 w-20" />
      <Skeleton className="h-12 w-32" />
    </div>
  );
}

function CostBreakdownSkeleton() {
  return (
    <div className="rounded-lg border border-surface-border bg-white p-5 space-y-3">
      <Skeleton className="h-3 w-32" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-px w-full" />
      <Skeleton className="h-5 w-full" />
    </div>
  );
}

function DocumentsSkeleton() {
  return (
    <div className="space-y-3">
      {[1, 2].map((i) => (
        <div
          key={i}
          className="rounded-lg border border-surface-border bg-white p-4 space-y-2"
        >
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-4 w-32" />
        </div>
      ))}
    </div>
  );
}

function FeedbackSection() {
  const [feedback, setFeedback] = useState<"up" | "down" | null>(null);

  if (feedback) {
    return (
      <div className="text-center py-4">
        <p className="text-sm text-text-secondary">
          Thanks for your feedback!
        </p>
      </div>
    );
  }

  return (
    <div className="text-center py-4 space-y-2">
      <p className="text-sm text-text-secondary">Was this helpful?</p>
      <div className="flex items-center justify-center gap-3">
        <button
          onClick={() => setFeedback("up")}
          className="p-2 rounded-lg border border-surface-border hover:bg-surface-secondary hover:border-confidence-strong transition-colors text-text-secondary hover:text-confidence-strong"
        >
          <ThumbsUp className="h-4 w-4" />
        </button>
        <button
          onClick={() => setFeedback("down")}
          className="p-2 rounded-lg border border-surface-border hover:bg-surface-secondary hover:border-confidence-weak transition-colors text-text-secondary hover:text-confidence-weak"
        >
          <ThumbsDown className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12">
      <div className="h-16 w-16 rounded-full bg-gray-2 flex items-center justify-center mb-4">
        <Package className="h-8 w-8 text-text-muted" strokeWidth={1.5} />
      </div>
      <p className="text-base font-semibold text-text-primary mb-1">
        Your estimate will appear here
      </p>
      <p className="text-sm text-text-secondary max-w-xs">
        Search for a product above to see duty rates, cost breakdown, and
        recommended documents.
      </p>
    </div>
  );
}

export function ResultsPanel({
  duties,
  dutiesLoading,
  documents,
  documentsLoading,
  greenlight,
  greenlightLoading,
  showGreenlight,
  provider,
  descriptionStatus,
}: ResultsPanelProps) {
  const isZonos = provider === "zonos";
  const unrecognizable = descriptionStatus === "UNRECOGNIZABLE";
  const greenlightVisible = isZonos && showGreenlight && !unrecognizable;
  const isEmpty =
    !unrecognizable &&
    !duties &&
    !dutiesLoading &&
    !documents &&
    !documentsLoading &&
    !greenlight &&
    !greenlightLoading;
  const [breakdownOpen, setBreakdownOpen] = useState(false);

  return (
    <Card className="bg-gray-1 border-transparent shadow-sm">
      <CardHeader>
        <CardTitle>Costs</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {isEmpty ? (
          <EmptyState />
        ) : (
          <>
            {/* Zonos Greenlight — export readiness verdict (Zonos-only, togglable via tweaks) */}
            {greenlightVisible && (greenlight || greenlightLoading) && (
              <GreenlightCard
                greenlight={greenlight}
                loading={greenlightLoading}
              />
            )}

            {/* Description couldn't be validated — no meaningful estimate to
                show, but Create shipment stays available (spec: don't block). */}
            {unrecognizable && (
              <div className="rounded-lg border border-surface-border bg-white p-5 animate-fade-in-up">
                <div className="flex flex-col items-center justify-center text-center py-7">
                  <div className="h-16 w-16 rounded-full bg-gray-2 flex items-center justify-center mb-4">
                    <Globe
                      className="h-8 w-8 text-text-muted"
                      strokeWidth={1.5}
                    />
                  </div>
                  <p className="text-base font-semibold text-text-primary mb-1">
                    We can&apos;t estimate duties and taxes yet
                  </p>
                  <p className="text-sm text-text-secondary max-w-xs">
                    Add more detail to your description to see an estimate.
                  </p>
                </div>
              </div>
            )}

            {/* Duty rate */}
            {unrecognizable ? null : dutiesLoading ? (
              <DutyRateSkeleton />
            ) : duties ? (
              <div className="rounded-lg border border-surface-border bg-white p-5 animate-fade-in-up">
                <p className="text-xs font-semibold uppercase tracking-wider text-text-secondary mb-2">
                  <GlossaryTerm id="duty-rate">Duty Rate</GlossaryTerm>
                </p>
                <p className="text-5xl font-light text-text-primary">
                  {getEffectiveRateDisplay(duties)}
                </p>
                <InlineMicroExplanation
                  topicId="duty-rate"
                  learnMoreSlug="duty-rate"
                  className="mt-3"
                />
              </div>
            ) : null}

            {/* Cost breakdown */}
            {unrecognizable ? null : dutiesLoading ? (
              <CostBreakdownSkeleton />
            ) : duties ? (
              <div className="rounded-lg border border-surface-border bg-white p-5 animate-fade-in-up">
                <p className="text-xs font-semibold uppercase tracking-wider text-text-secondary mb-3">
                  Costs Breakdown
                </p>
                <div className="space-y-2">
                  {getCostBreakdownRows(duties).map((item, i) => (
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
                <InlineMicroExplanation
                  topicId="landed-cost"
                  learnMoreSlug="landed-cost"
                  className="mt-2"
                />
                {duties.breakdown && (
                  <button
                    type="button"
                    onClick={() => setBreakdownOpen(true)}
                    className="mt-3 text-sm text-text-link hover:underline flex items-center gap-1 group"
                  >
                    View detailed breakdown
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </button>
                )}
              </div>
            ) : null}

            {/* Estimate disclaimer */}
            {!unrecognizable && duties && !dutiesLoading && (
              <p className="text-xs text-text-muted animate-fade-in-up">
                <Glossarize
                  text={
                    duties.disclaimer ||
                    "These are estimates based on general tariff schedules and may not reflect the exact duties and taxes for your shipment. Consult a licensed customs broker for precise calculations."
                  }
                />
              </p>
            )}

            {/* Recommended documents — Claude-only (Zonos doesn't have document
                recommendations); hidden entirely when the description is
                unrecognizable. */}
            {!isZonos && !unrecognizable && (
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-text-primary">
                    Recommended documents
                  </h3>
                  <WhyButton
                    learnMoreSlug="commercial-invoice"
                    topic="document list"
                  />
                </div>
                <InlineMicroExplanation
                  topicId="required-documents"
                  learnMoreSlug="commercial-invoice"
                  className="mb-3 mt-0.5"
                />

                {documentsLoading ? (
                  <DocumentsSkeleton />
                ) : documents?.requiredDocuments?.length ? (
                  <div className="space-y-3">
                    {documents.requiredDocuments.map((doc, i) => {
                      const required = /commercial invoice/i.test(doc.name);
                      return (
                        <div
                          key={i}
                          className="rounded-lg border border-surface-border bg-white p-4 flex items-start gap-3 animate-fade-in-up"
                          style={{ animationDelay: `${i * 75}ms` }}
                        >
                          <FileText
                            className="h-5 w-5 text-text-secondary shrink-0 mt-0.5"
                            strokeWidth={1.75}
                          />
                          <div className="min-w-0">
                            <p className="font-semibold text-sm text-text-primary mb-1">
                              <Glossarize text={doc.name} />
                              {required && (
                                <span className="text-fedex-orange"> *</span>
                              )}
                            </p>
                            <div className="flex items-center gap-3">
                              <button className="text-sm text-text-link underline hover:no-underline">
                                View requirements
                              </button>
                              {doc.formUrl && (
                                <button className="text-sm text-text-link underline hover:no-underline">
                                  View form
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            )}

            {/* CTAs */}
            <div className="space-y-3">
              <Button
                variant="orange"
                className="w-full h-12 font-bold uppercase tracking-wide"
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

            {/* Feedback */}
            <FeedbackSection />
          </>
        )}
      </CardContent>

      {/* Detailed breakdown side panel — only renders when rich data is available */}
      {duties?.breakdown && (
        <BreakdownSheet
          open={breakdownOpen}
          onOpenChange={setBreakdownOpen}
          breakdown={duties.breakdown}
        />
      )}
    </Card>
  );
}
