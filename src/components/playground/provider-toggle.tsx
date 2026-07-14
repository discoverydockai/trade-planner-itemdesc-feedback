"use client";

import type { Provider } from "@/lib/providers/types";

interface ProviderToggleProps {
  provider: Provider;
  onChange: (provider: Provider) => void;
}

const OPTIONS: { id: Provider; label: string }[] = [
  { id: "claude", label: "Claude" },
  { id: "zonos", label: "Zonos" },
];

export function ProviderToggle({ provider, onChange }: ProviderToggleProps) {
  return (
    <div className="inline-flex items-center gap-0.5 p-0.5 rounded-full bg-white/15 border border-white/25 whitespace-nowrap">
      {OPTIONS.map(({ id, label }) => {
        const active = id === provider;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onChange(id)}
            className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium transition-all duration-300 ${
              active
                ? "bg-white text-fedex-purple shadow-sm"
                : "text-white/70 hover:text-white"
            }`}
            aria-pressed={active}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
