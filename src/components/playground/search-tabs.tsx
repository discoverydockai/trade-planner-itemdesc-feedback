"use client";

import { useRef } from "react";
import { Package, Link2, Camera } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export type SearchMode = "product" | "url" | "image" | "hs" | "invoice";

interface SearchTabsProps {
  mode: SearchMode;
  onChange: (mode: SearchMode) => void;
}

const COMING_SOON = "Coming soon — this feature isn't part of the current test.";

const TABS: {
  id: SearchMode;
  label: string;
  Icon: typeof Package;
  disabled?: boolean;
}[] = [
  { id: "product", label: "Description", Icon: Package },
  { id: "url", label: "URL", Icon: Link2, disabled: true },
  { id: "image", label: "Image", Icon: Camera, disabled: true },
];

export function SearchTabs({ mode, onChange }: SearchTabsProps) {
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const selectByIndex = (index: number) => {
    const tab = TABS[index];
    if (!tab || tab.disabled) return;
    onChange(tab.id);
    tabRefs.current[index]?.focus();
  };

  // Roving focus moves only between enabled tabs.
  const enabledIndexes = TABS.map((t, i) => (t.disabled ? -1 : i)).filter(
    (i) => i >= 0
  );

  const handleKeyDown = (e: React.KeyboardEvent, currentIndex: number) => {
    const pos = enabledIndexes.indexOf(currentIndex);
    const last = enabledIndexes.length - 1;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      selectByIndex(enabledIndexes[pos === last ? 0 : pos + 1]);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      selectByIndex(enabledIndexes[pos === 0 ? last : pos - 1]);
    } else if (e.key === "Home") {
      e.preventDefault();
      selectByIndex(enabledIndexes[0]);
    } else if (e.key === "End") {
      e.preventDefault();
      selectByIndex(enabledIndexes[last]);
    }
  };

  return (
    <div
      role="tablist"
      aria-label="Search input mode"
      className="inline-flex h-10 items-center gap-1 p-1 rounded-full bg-gray-2 mb-4"
    >
      {TABS.map(({ id, label, Icon, disabled }, index) => {
        const active = id === mode;
        const button = (
          <button
            key={id}
            ref={(el) => {
              tabRefs.current[index] = el;
            }}
            type="button"
            role="tab"
            aria-selected={active}
            aria-disabled={disabled || undefined}
            tabIndex={active ? 0 : -1}
            onClick={() => {
              if (!disabled) onChange(id);
            }}
            onKeyDown={(e) => handleKeyDown(e, index)}
            className={`flex h-8 items-center gap-2 whitespace-nowrap px-4 rounded-full text-sm font-semibold transition-all duration-300 ${
              active
                ? "bg-fedex-purple text-text-inverse shadow-sm"
                : disabled
                ? "text-text-muted cursor-not-allowed"
                : "text-text-secondary hover:text-fedex-purple hover:bg-fedex-purple-light"
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        );

        if (!disabled) return button;
        return (
          <Tooltip key={id}>
            <TooltipTrigger asChild>{button}</TooltipTrigger>
            <TooltipContent>{COMING_SOON}</TooltipContent>
          </Tooltip>
        );
      })}
    </div>
  );
}
