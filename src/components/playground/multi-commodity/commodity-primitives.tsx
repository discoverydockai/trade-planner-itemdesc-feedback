"use client";

import { ChevronRight, FileText } from "lucide-react";
import { countries } from "@/lib/countries";
import { rateTone, fmtPct } from "./commodity-math";

const COUNTRY_FLAG: Record<string, string> = {
  US: "🇺🇸",
  DE: "🇩🇪",
  CN: "🇨🇳",
  IN: "🇮🇳",
  VN: "🇻🇳",
  PT: "🇵🇹",
  NL: "🇳🇱",
  FR: "🇫🇷",
  GB: "🇬🇧",
  IT: "🇮🇹",
  ES: "🇪🇸",
  JP: "🇯🇵",
  KR: "🇰🇷",
  CA: "🇨🇦",
  MX: "🇲🇽",
  BR: "🇧🇷",
  AU: "🇦🇺",
  CH: "🇨🇭",
  SE: "🇸🇪",
  BE: "🇧🇪",
  AT: "🇦🇹",
  PL: "🇵🇱",
  SG: "🇸🇬",
  HK: "🇭🇰",
  TW: "🇹🇼",
  TH: "🇹🇭",
  ZA: "🇿🇦",
  AE: "🇦🇪",
  SA: "🇸🇦",
  IL: "🇮🇱",
};

// Accept either a country name ("Vietnam") or ISO 2 code ("VN").
export function countryCode(input: string): string {
  if (!input) return "";
  if (input.length === 2 && input.toUpperCase() === input) return input;
  const match = countries.find(
    (c) => c.name.toLowerCase() === input.toLowerCase()
  );
  return match?.code ?? input.slice(0, 2).toUpperCase();
}

export function Flag({ code }: { code: string }) {
  const c = countryCode(code);
  return <span className="text-sm">{COUNTRY_FLAG[c] ?? "🏳️"}</span>;
}

export function HSChip({ code }: { code: string }) {
  return (
    <span
      className="font-mono text-xs font-medium tracking-tight whitespace-nowrap rounded px-1.5 py-0.5"
      style={{ color: "#4D148C", background: "#F4EDFD" }}
    >
      {code || "—"}
    </span>
  );
}

export function RateBadge({
  rate,
  loading,
}: {
  rate: number;
  loading?: boolean;
}) {
  if (loading) {
    return (
      <span
        className="inline-block h-6 w-14 rounded animate-pulse"
        style={{ background: "#EEF1F5" }}
      />
    );
  }
  const tone = rateTone(rate);
  return (
    <span
      className="inline-flex items-baseline gap-1 rounded-md px-2.5 py-1 text-xs font-semibold tabular-nums"
      style={{ color: tone.fg, background: tone.bg }}
    >
      {fmtPct(rate)}
    </span>
  );
}

export function RateDot({ rate }: { rate: number }) {
  const tone = rateTone(rate);
  return (
    <span
      className="inline-block h-2 w-2 rounded-full"
      style={{ background: tone.fg }}
    />
  );
}

export function ItemDot({ n, size = 22 }: { n: number; size?: number }) {
  return (
    <span
      className="inline-flex items-center justify-center rounded-full bg-white font-mono font-semibold"
      style={{
        width: size,
        height: size,
        border: "1px solid #D5DAE2",
        fontSize: 11,
        color: "#5A5A5A",
      }}
    >
      {n}
    </span>
  );
}

export function ItemChip({ n }: { n: number }) {
  return (
    <span
      className="inline-flex items-center justify-center font-mono font-semibold rounded"
      style={{
        minWidth: 20,
        height: 20,
        padding: "0 5px",
        fontSize: 11,
        color: "#4D148C",
        background: "#F4EDFD",
      }}
    >
      {n}
    </span>
  );
}

export function Req() {
  return <span className="text-fedex-orange font-bold ml-0.5">*</span>;
}

export function Chevron({ open }: { open: boolean }) {
  return (
    <ChevronRight
      className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-90" : ""}`}
      strokeWidth={2}
    />
  );
}

export function DocIcon({ size = 16 }: { size?: number }) {
  return <FileText style={{ width: size, height: size }} strokeWidth={1.6} />;
}
