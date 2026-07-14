"use client";

import { Umbrella, Shirt, Laptop, type LucideIcon } from "lucide-react";

interface QuickChipsProps {
  onChipClick: (description: string) => void;
}

interface Chip {
  Icon: LucideIcon;
  label: string;
  description: string;
}

const CHIPS: Chip[] = [
  {
    Icon: Umbrella,
    label: "Umbrella",
    description: "Compact folding umbrella, polyester canopy, steel ribs and shaft",
  },
  {
    Icon: Shirt,
    label: "T-shirt",
    description: "Cotton t-shirt, 180gsm, screen-printed graphic",
  },
  {
    Icon: Laptop,
    label: "Laptop",
    description: "14-inch laptop, 16GB RAM, 512GB SSD",
  },
];

/**
 * Empty-state chips that run a search with a rich product description
 * when clicked. Matches the live gr-beta examples (icons, no emoji).
 */
export function QuickChips({ onChipClick }: QuickChipsProps) {
  return (
    <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
      <span className="text-sm text-text-secondary">Try</span>
      {CHIPS.map((chip) => (
        <button
          key={chip.label}
          type="button"
          onClick={() => onChipClick(chip.description)}
          className="inline-flex items-center gap-1.5 rounded-full border border-surface-border bg-white px-3 py-1 text-sm text-text-secondary transition-colors hover:border-fedex-purple hover:text-fedex-purple"
        >
          <chip.Icon aria-hidden="true" className="h-4 w-4" />
          <span>{chip.label}</span>
        </button>
      ))}
    </div>
  );
}
