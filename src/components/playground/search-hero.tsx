"use client";

import { type RefObject } from "react";
import { QuickChips } from "@/components/playground/quick-chips";
import { SearchTabs, type SearchMode } from "@/components/playground/search-tabs";
import { GlobePulse } from "@/components/ui/cobe-globe-pulse";
import { TooltipProvider } from "@/components/ui/tooltip";

interface SearchHeroProps {
  query: string;
  onQueryChange: (query: string) => void;
  onSearch: (query: string, mode?: SearchMode) => void;
  mode: SearchMode;
  onModeChange: (mode: SearchMode) => void;
  inputRef?: RefObject<HTMLInputElement>;
}

export function SearchHero({
  query,
  onQueryChange,
  onSearch,
  mode,
  onModeChange,
  inputRef,
}: SearchHeroProps) {
  const handleSearch = () => {
    if (query.trim()) {
      onSearch(query.trim(), mode);
    }
  };

  const handleChipClick = (description: string) => {
    onQueryChange(description);
    onSearch(description, "product");
  };

  return (
    <TooltipProvider delayDuration={200}>
      <section className="bg-white py-20 md:py-28 relative overflow-hidden">
        {/* Spinning cobe globe background (decorative) */}
        <div
          aria-hidden="true"
          className="absolute inset-0 z-0 pointer-events-none flex items-center justify-center"
        >
          <div
            className="w-[min(640px,90vw)] aspect-square opacity-30 translate-y-12 md:translate-y-16"
            style={{
              WebkitMaskImage:
                "radial-gradient(circle at center, black 45%, transparent 75%)",
              maskImage:
                "radial-gradient(circle at center, black 45%, transparent 75%)",
            }}
          >
            <GlobePulse />
          </div>
        </div>
        <div className="max-w-2xl mx-auto text-center px-4 sm:px-6 relative z-10">
          <h1 className="text-4xl md:text-5xl font-light text-text-primary mb-3">
            Know before you ship
          </h1>

          <p className="text-base text-text-secondary mb-8">
            See duties, taxes, and recommended documents for any international
            shipment in seconds.
          </p>

          {/* Segmented tabs (URL and Image are visible but disabled) */}
          <SearchTabs mode={mode} onChange={onModeChange} />

          {/* Search bar — input and button sit flush on sm+ screens */}
          <div className="flex flex-col sm:flex-row items-stretch gap-3 sm:gap-0">
            <div className="w-full sm:flex-1 flex items-center bg-white rounded-lg sm:rounded-r-none border border-surface-border h-14 px-4 focus-within:shadow-[inset_3px_0_0_0_theme(colors.fedex.purple)] transition-colors">
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => onQueryChange(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                placeholder="What are you shipping?"
                className="flex-1 text-sm text-text-primary placeholder:text-text-muted bg-transparent outline-none animate-fade-in"
              />
            </div>
            <button
              onClick={handleSearch}
              className="bg-fedex-orange hover:bg-fedex-orange-hover text-text-inverse text-sm font-bold uppercase tracking-wide h-14 px-8 rounded-lg sm:rounded-l-none transition-colors shrink-0 w-full sm:w-auto"
            >
              Search
            </button>
          </div>

          {/* Quick-pick example chips */}
          <QuickChips onChipClick={handleChipClick} />
        </div>
      </section>
    </TooltipProvider>
  );
}
