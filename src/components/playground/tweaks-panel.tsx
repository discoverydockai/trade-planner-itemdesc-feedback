"use client";

import { SlidersHorizontal, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type Layout = "two-column" | "stacked";
export type CommodityView = "summary-rows" | "dense-table";
export type HintStyle = "questions" | "text";

export interface Tweaks {
  showGreenlight: boolean;
  layout: Layout;
  commodityView: CommodityView;
  hintStyle: HintStyle;
}

interface TweaksPanelProps {
  open: boolean;
  onClose: () => void;
  tweaks: Tweaks;
  onChange: (next: Tweaks) => void;
  hasMultiCommodity?: boolean;
}

interface TweaksToggleProps {
  open: boolean;
  onToggle: () => void;
}

export function TweaksToggle({ open, onToggle }: TweaksToggleProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label="Toggle tweaks panel"
      aria-pressed={open}
      className={`h-8 w-8 rounded-full flex items-center justify-center transition-colors ${
        open
          ? "bg-white text-fedex-purple"
          : "text-white/80 hover:text-white hover:bg-white/15"
      }`}
    >
      <SlidersHorizontal className="h-4 w-4" strokeWidth={1.75} />
    </button>
  );
}

const LAYOUT_OPTIONS: { id: Layout; label: string }[] = [
  { id: "two-column", label: "Two-column" },
  { id: "stacked", label: "Stacked" },
];

const COMMODITY_VIEW_OPTIONS: { id: CommodityView; label: string }[] = [
  { id: "summary-rows", label: "Summary rows" },
  { id: "dense-table", label: "Dense table" },
];

const HINT_STYLE_OPTIONS: { id: HintStyle; label: string }[] = [
  { id: "text", label: "Text" },
  { id: "questions", label: "Questions" },
];

function SegmentedControl<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (next: T) => void;
  options: { id: T; label: string }[];
}) {
  return (
    <div className="flex items-center gap-0.5 rounded-full border border-surface-border bg-gray-1 p-0.5">
      {options.map(({ id, label }) => {
        const active = id === value;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onChange(id)}
            aria-pressed={active}
            className={cn(
              "flex-1 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors",
              active
                ? "bg-fedex-purple text-text-inverse shadow-sm"
                : "text-text-secondary hover:text-fedex-purple"
            )}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}

export function TweaksPanel({
  open,
  onClose,
  tweaks,
  onChange,
  hasMultiCommodity,
}: TweaksPanelProps) {
  if (!open) return null;

  return (
    <div
      className="fixed bottom-4 right-4 z-50 w-72 rounded-xl border border-surface-border bg-white shadow-lg animate-fade-in-up"
      role="dialog"
      aria-label="Tweaks"
    >
      <div className="flex items-center justify-between px-4 py-3 border-b border-surface-border">
        <div className="flex items-center gap-2">
          <SlidersHorizontal
            className="h-4 w-4 text-fedex-purple"
            strokeWidth={1.75}
          />
          <p className="text-sm font-semibold text-text-primary">Tweaks</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close tweaks"
          className="text-text-muted hover:text-text-primary transition-colors"
        >
          <X className="h-4 w-4" strokeWidth={1.75} />
        </button>
      </div>

      <div className="px-4 py-4 space-y-5">
        <div className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
            Layout
          </p>
          <SegmentedControl
            value={tweaks.layout}
            onChange={(next) => onChange({ ...tweaks, layout: next })}
            options={LAYOUT_OPTIONS}
          />
        </div>

        <div className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
            Description hints
          </p>
          <SegmentedControl
            value={tweaks.hintStyle}
            onChange={(next) => onChange({ ...tweaks, hintStyle: next })}
            options={HINT_STYLE_OPTIONS}
          />
          <p className="text-xs text-text-secondary">
            How missing attributes from the description check are presented.
          </p>
        </div>

        {hasMultiCommodity && (
          <div className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
              Multi-commodity view
            </p>
            <SegmentedControl
              value={tweaks.commodityView}
              onChange={(next) =>
                onChange({ ...tweaks, commodityView: next })
              }
              options={COMMODITY_VIEW_OPTIONS}
            />
            <p className="text-xs text-text-secondary">
              Switch between summary rows with per-item drill-in and a dense table for side-by-side comparison.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
