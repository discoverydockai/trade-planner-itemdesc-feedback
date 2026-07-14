"use client";

import { FedExLogo } from "@/components/layout/fedex-logo";
import { SAMPLE_SHIPMENTS } from "@/lib/sample-shipments";

const FADE_MASK =
  "linear-gradient(to bottom, transparent 0%, black 18%, black 82%, transparent 100%)";

export function ShipmentTicker() {
  // Duplicate the list so the vertical marquee loop is seamless.
  const items = SAMPLE_SHIPMENTS.concat(SAMPLE_SHIPMENTS);

  return (
    <section className="w-full mt-16 mb-20">
      <div className="max-w-xl mx-auto px-6 text-center mb-6">
        <p className="text-xs font-medium text-text-primary">
          {/* inline-flex + gap-1 gives an exact 4px gap before the logo; a plain
              word space is narrower and varies with the font. */}
          <span className="inline-flex items-center gap-1">
            Shipped with
            <FedExLogo width={36} height={10} className="shrink-0 text-fedex-purple" />
          </span>
        </p>
        <p className="text-xs text-text-muted mt-1">
          Every day, items like these cross borders through the FedEx network.
        </p>
      </div>
      <div
        className="relative w-full overflow-hidden h-[140px]"
        style={{
          WebkitMaskImage: FADE_MASK,
          maskImage: FADE_MASK,
        }}
        aria-hidden="true"
      >
        <div className="flex flex-col items-center gap-3 animate-marquee-vertical">
          {items.map((s, i) => (
            <div
              key={i}
              className="inline-flex items-center gap-2 text-xs text-text-secondary whitespace-nowrap"
            >
              <span className="font-medium text-text-primary">{s.from}</span>
              <span className="text-text-muted">→</span>
              <span className="font-medium text-text-primary">{s.to}</span>
              <span className="text-text-muted">·</span>
              <span>{s.product}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
