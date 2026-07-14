import type {
  CommodityResult,
  CommodityDocument,
  ShipmentTotals,
} from "@/lib/types";

// VAT defaults by destination country name. Demo-grade — falls back to 19%
// (EU baseline) when destination isn't recognised. No freight in totals;
// landed cost = items + duty + VAT.
const VAT_BY_DESTINATION: Record<string, number> = {
  "United States": 0,
  Germany: 19,
  Netherlands: 21,
  France: 20,
  "United Kingdom": 20,
  Italy: 22,
  Spain: 21,
  Belgium: 21,
  Austria: 20,
  Poland: 23,
  Sweden: 25,
  Switzerland: 8.1,
  Canada: 5,
  Australia: 10,
  Japan: 10,
  China: 13,
  Mexico: 16,
  Brazil: 17,
  India: 18,
  "South Korea": 10,
  Singapore: 9,
  "Hong Kong": 0,
  Taiwan: 5,
  Thailand: 7,
  Vietnam: 10,
  "South Africa": 15,
  "United Arab Emirates": 5,
  "Saudi Arabia": 15,
  Israel: 17,
};

export function vatRateFor(destination: string): number {
  return VAT_BY_DESTINATION[destination] ?? 19;
}

export function recalcItem(
  it: CommodityResult,
  vatRate: number
): CommodityResult {
  const duty = it.value * (it.dutyRate / 100);
  const vat = (it.value + duty) * (vatRate / 100);
  const itemTotal = it.value + duty + vat;
  return { ...it, duty, vat, itemTotal };
}

export function computeTotals(
  items: CommodityResult[],
  currency: string
): ShipmentTotals {
  let itemsValue = 0;
  let duty = 0;
  let vat = 0;
  for (const it of items) {
    itemsValue += it.value;
    duty += it.duty;
    vat += it.vat;
  }
  const landed = itemsValue + duty + vat;
  const effectiveRate = itemsValue > 0 ? (duty / itemsValue) * 100 : 0;
  return { itemsValue, duty, vat, landed, effectiveRate, currency };
}

// Roll up a list of per-item document arrays into a deduplicated list,
// with triggeredByIds tracking which commodities asked for each document.
export function mergeDocuments(
  perItem: Array<{ id: number; documents: CommodityDocument[] }>
): CommodityDocument[] {
  const map = new Map<string, CommodityDocument>();
  for (const { id, documents } of perItem) {
    for (const doc of documents) {
      const existing = map.get(doc.key);
      if (existing) {
        if (!existing.triggeredByIds.includes(id)) {
          existing.triggeredByIds.push(id);
        }
      } else {
        map.set(doc.key, {
          ...doc,
          triggeredByIds: [id],
        });
      }
    }
  }
  const out = Array.from(map.values());
  out.sort((a, b) => {
    if (a.required !== b.required) return a.required ? -1 : 1;
    return a.name.localeCompare(b.name);
  });
  return out;
}

export function fmtMoney(n: number, currency = "USD"): string {
  const symbol = currency === "USD" ? "$" : "";
  return (
    symbol +
    n.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  );
}

export function fmtPct(n: number): string {
  if (n === 0) return "0%";
  const fixed = n.toFixed(1);
  return fixed.endsWith(".0") ? fixed.slice(0, -2) + "%" : fixed + "%";
}

export function rateTone(rate: number): {
  fg: string;
  bg: string;
  label: string;
} {
  if (rate === 0)
    return { fg: "#067647", bg: "#EBFFEB", label: "Free" };
  if (rate < 5) return { fg: "#171B21", bg: "#EEF1F5", label: "Low" };
  if (rate < 12)
    return { fg: "#B25E09", bg: "#FFF4E5", label: "Moderate" };
  return { fg: "#740F0E", bg: "#FBEAEA", label: "High" };
}
