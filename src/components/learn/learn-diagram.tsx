import type { ReactNode } from "react";

/**
 * Minimal stub illustration for concept-heavy topics with no video yet.
 * Clearly marked as a placeholder; real diagrams replace these later.
 */
const STUBS: Record<string, { label: string; art: ReactNode }> = {
  "hs-code": {
    label: "How an HS code breaks down",
    art: (
      <g>
        {["Chapter", "Heading", "Subheading", "National"].map((t, i) => (
          <g key={t}>
            <rect
              x={12 + i * 70}
              y={20}
              width={60}
              height={36}
              rx={4}
              className="fill-white stroke-surface-border"
            />
            <text
              x={42 + i * 70}
              y={42}
              textAnchor="middle"
              className="fill-text-muted text-[9px]"
            >
              {t}
            </text>
          </g>
        ))}
      </g>
    ),
  },
  "country-of-origin": {
    label: "Made in one country, shipped through others",
    art: (
      <g>
        <circle cx={48} cy={38} r={20} className="fill-white stroke-surface-border" />
        <text x={48} y={41} textAnchor="middle" className="fill-text-muted text-[9px]">
          Made
        </text>
        <line x1={70} y1={38} x2={130} y2={38} className="stroke-surface-border" />
        <circle cx={152} cy={38} r={20} className="fill-white stroke-surface-border" />
        <text x={152} y={41} textAnchor="middle" className="fill-text-muted text-[9px]">
          Shipped
        </text>
      </g>
    ),
  },
  "customs-broker": {
    label: "A broker between you and customs",
    art: (
      <g>
        {["Shipper", "Broker", "Customs"].map((t, i) => (
          <g key={t}>
            <rect
              x={20 + i * 90}
              y={20}
              width={70}
              height={36}
              rx={4}
              className="fill-white stroke-surface-border"
            />
            <text
              x={55 + i * 90}
              y={42}
              textAnchor="middle"
              className="fill-text-muted text-[9px]"
            >
              {t}
            </text>
          </g>
        ))}
      </g>
    ),
  },
};

export function LearnDiagram({ topic }: { topic: string }) {
  const stub = STUBS[topic];
  if (!stub) return null;

  return (
    <figure className="my-4">
      <div className="w-full rounded-lg border border-dashed border-surface-border bg-surface-secondary p-3">
        <svg viewBox="0 0 296 76" className="w-full" role="img" aria-label={stub.label}>
          {stub.art}
        </svg>
      </div>
      <figcaption className="mt-1.5 text-xs text-text-muted">
        Diagram placeholder — {stub.label}
      </figcaption>
    </figure>
  );
}
