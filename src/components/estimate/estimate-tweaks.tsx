"use client";

import { LayoutGrid, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { EstimateLayout } from "./use-estimate";

const LAYOUT_OPTIONS: { id: EstimateLayout; label: string; hint: string }[] = [
  { id: "two-column", label: "Two-column", hint: "Inputs left, live result right." },
  { id: "wizard", label: "Guided steps", hint: "One step at a time: shipment → product → result." },
  { id: "stacked", label: "Stacked", hint: "One column, top to bottom. Great on mobile." },
];

export function EstimateTweaksToggle({
  open,
  onToggle,
}: {
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label="Change layout"
      aria-pressed={open}
      className={`h-8 w-8 rounded-full flex items-center justify-center transition-colors ${
        open
          ? "bg-white text-fedex-purple"
          : "text-white/80 hover:text-white hover:bg-white/15"
      }`}
    >
      <LayoutGrid className="h-4 w-4" strokeWidth={1.75} />
    </button>
  );
}

export function EstimateTweaksPanel({
  open,
  onClose,
  layout,
  onChange,
}: {
  open: boolean;
  onClose: () => void;
  layout: EstimateLayout;
  onChange: (next: EstimateLayout) => void;
}) {
  if (!open) return null;

  return (
    <div
      className="fixed bottom-4 right-4 z-50 w-72 rounded-xl border border-surface-border bg-white shadow-lg animate-fade-in-up"
      role="dialog"
      aria-label="Layout"
    >
      <div className="flex items-center justify-between px-4 py-3 border-b border-surface-border">
        <div className="flex items-center gap-2">
          <LayoutGrid className="h-4 w-4 text-fedex-purple" strokeWidth={1.75} />
          <p className="text-sm font-semibold text-text-primary">Layout</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close layout panel"
          className="text-text-muted hover:text-text-primary transition-colors"
        >
          <X className="h-4 w-4" strokeWidth={1.75} />
        </button>
      </div>

      <div className="px-4 py-4 space-y-2">
        {LAYOUT_OPTIONS.map(({ id, label, hint }) => {
          const active = id === layout;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChange(id)}
              aria-pressed={active}
              className={cn(
                "w-full text-left rounded-lg border px-3 py-2.5 transition-colors",
                active
                  ? "border-fedex-purple bg-fedex-purple-light"
                  : "border-surface-border hover:border-fedex-purple"
              )}
            >
              <p
                className={cn(
                  "text-sm font-semibold",
                  active ? "text-fedex-purple" : "text-text-primary"
                )}
              >
                {label}
              </p>
              <p className="text-xs text-text-secondary">{hint}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
