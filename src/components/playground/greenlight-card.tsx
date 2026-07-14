"use client";

import { useState } from "react";
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  FileBadge,
  Globe,
  DollarSign,
  ShieldAlert,
  UserX,
  ChevronDown,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import type {
  GreenlightResponse,
  GreenlightVerdict,
  GreenlightRisk,
  GreenlightAreaId,
  GreenlightArea,
} from "@/lib/types";

interface GreenlightCardProps {
  greenlight: GreenlightResponse | null;
  loading: boolean;
}

const AREA_ICONS: Record<GreenlightAreaId, typeof FileBadge> = {
  hsCodeMatch: FileBadge,
  countryOfOrigin: Globe,
  customsValue: DollarSign,
  productRestrictions: ShieldAlert,
  deniedParty: UserX,
};

function verdictStyle(verdict: GreenlightVerdict) {
  switch (verdict) {
    case "readyToExport":
      return {
        icon: CheckCircle2,
        label: "Ready to export",
        text: "text-confidence-strong",
        bg: "bg-confidence-strong/10",
        border: "border-confidence-strong/30",
      };
    case "reviewRecommended":
      return {
        icon: AlertTriangle,
        label: "Review recommended",
        text: "text-confidence-ok",
        bg: "bg-confidence-ok/10",
        border: "border-confidence-ok/30",
      };
    case "doNotShip":
      return {
        icon: XCircle,
        label: "Do not ship",
        text: "text-confidence-weak",
        bg: "bg-confidence-weak/10",
        border: "border-confidence-weak/30",
      };
  }
}

function riskStyle(risk: GreenlightRisk) {
  switch (risk) {
    case "low":
      return {
        label: "Low",
        text: "text-confidence-strong",
        bg: "bg-confidence-strong/10",
      };
    case "medium":
      return {
        label: "Medium",
        text: "text-confidence-ok",
        bg: "bg-confidence-ok/10",
      };
    case "high":
      return {
        label: "High",
        text: "text-confidence-weak",
        bg: "bg-confidence-weak/10",
      };
  }
}

function AreaRow({
  area,
  expanded,
  onToggle,
  index,
}: {
  area: GreenlightArea;
  expanded: boolean;
  onToggle: () => void;
  index: number;
}) {
  const Icon = AREA_ICONS[area.id] ?? ShieldAlert;
  const risk = riskStyle(area.risk);
  const hasDeclaredPredicted = Boolean(area.declared || area.predicted);

  return (
    <div
      className="rounded-lg border border-surface-border bg-white animate-fade-in-up"
      style={{ animationDelay: `${index * 60}ms` }}
    >
      <button
        type="button"
        onClick={onToggle}
        className="w-full flex items-start gap-3 p-4 text-left hover:bg-gray-1 transition-colors rounded-lg"
      >
        <div className="h-8 w-8 rounded-md bg-gray-2 flex items-center justify-center flex-shrink-0">
          <Icon className="h-4 w-4 text-text-secondary" strokeWidth={1.75} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-text-primary">{area.label}</p>
          <p className="text-sm text-text-secondary mt-0.5">{area.summary}</p>
        </div>
        <div className="flex flex-col items-end gap-1 flex-shrink-0">
          <span
            className={`px-2 py-0.5 rounded-full text-xs font-semibold ${risk.bg} ${risk.text}`}
          >
            {risk.label}
          </span>
          <span className="text-[11px] text-text-muted">
            {area.confidence}% confident
          </span>
        </div>
        <ChevronDown
          className={`h-4 w-4 text-text-muted flex-shrink-0 mt-1 transition-transform ${
            expanded ? "rotate-180" : ""
          }`}
          strokeWidth={1.75}
        />
      </button>
      {expanded && (
        <div className="border-t border-surface-border px-4 py-3 space-y-3 animate-fade-in-up">
          {hasDeclaredPredicted && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-text-muted mb-1">
                  Declared
                </p>
                <p className="text-sm text-text-primary">
                  {area.declared || "—"}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-text-muted mb-1">
                  AI predicted
                </p>
                <p className="text-sm text-text-primary">
                  {area.predicted || "—"}
                </p>
              </div>
            </div>
          )}
          {area.detail && (
            <p className="text-sm text-text-secondary leading-relaxed">
              {area.detail}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export function GreenlightCardSkeleton() {
  return (
    <div className="rounded-lg border border-surface-border bg-white p-4 space-y-4">
      <div className="flex items-center gap-3">
        <Skeleton className="h-10 w-10 rounded-full" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-3 w-full" />
        </div>
        <Skeleton className="h-8 w-16" />
      </div>
      <div className="space-y-2">
        {[0, 1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-14 w-full" />
        ))}
      </div>
    </div>
  );
}

export function GreenlightCard({ greenlight, loading }: GreenlightCardProps) {
  const [expanded, setExpanded] = useState<GreenlightAreaId | null>(null);

  if (loading) return <GreenlightCardSkeleton />;
  if (!greenlight) return null;

  const v = verdictStyle(greenlight.verdict);
  const VerdictIcon = v.icon;

  return (
    <div className="space-y-3 animate-fade-in-up">
      <div
        className={`rounded-lg border ${v.border} ${v.bg} p-4 flex items-start gap-4`}
      >
        <VerdictIcon
          className={`h-10 w-10 ${v.text} flex-shrink-0`}
          strokeWidth={1.75}
        />
        <div className="flex-1 min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-text-secondary">
            Greenlight
          </p>
          <p className={`text-lg font-semibold ${v.text} leading-tight`}>
            {v.label}
          </p>
          <p className="text-sm text-text-secondary mt-1">
            {greenlight.summary}
          </p>
        </div>
        <div className="text-right flex-shrink-0">
          <p className="text-2xl font-light text-text-primary leading-none">
            {greenlight.overallConfidence}%
          </p>
          <p className="text-[11px] text-text-muted mt-1">confidence</p>
        </div>
      </div>

      <div className="space-y-2">
        {greenlight.areas.map((area, i) => (
          <AreaRow
            key={area.id}
            area={area}
            index={i}
            expanded={expanded === area.id}
            onToggle={() =>
              setExpanded((prev) => (prev === area.id ? null : area.id))
            }
          />
        ))}
      </div>

      {greenlight.disclaimer && (
        <p className="text-xs text-text-muted">{greenlight.disclaimer}</p>
      )}
    </div>
  );
}
