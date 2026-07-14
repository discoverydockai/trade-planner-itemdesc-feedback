import { countries } from "@/lib/countries";
import { vatRateFor } from "@/components/playground/multi-commodity/commodity-math";
import type {
  DutiesBreakdown,
  DutiesLineItem,
  DutiesResponse,
  EstimateRequest,
} from "@/lib/types";

// ---------------------------------------------------------------------------
// Money formatting (currency-aware)
// ---------------------------------------------------------------------------

export function formatMoney(amount: number, currency = "USD"): string {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

// ---------------------------------------------------------------------------
// PRD totals bucketing
//
// The PRD's Step-3 totals card splits import charges into "Country fees"
// (government) and "Carrier fees" (brokerage / handling). Both Zonos and the
// deterministic fallback tag each fee line with a `type`, so we bucket by that.
// ---------------------------------------------------------------------------

const CARRIER_FEE_TYPES = new Set([
  "BROKERAGE_FEE",
  "DISBURSEMENT",
  "ADVANCEMENT",
  "CURRENCY_CONVERSION_FEE",
  "INSURANCE",
  "CARRIER",
]);

export interface PrdTotals {
  items: number;
  shipping: number;
  duty: number;
  tax: number;
  countryFees: number;
  carrierFees: number;
  landed: number;
  currency: string;
}

export function bucketFeesForPrd(
  breakdown: DutiesBreakdown,
  currency = "USD"
): PrdTotals {
  let countryFees = 0;
  let carrierFees = 0;
  for (const f of breakdown.fees) {
    if (f.type && CARRIER_FEE_TYPES.has(f.type.toUpperCase())) {
      carrierFees += f.amount;
    } else {
      countryFees += f.amount;
    }
  }
  const s = breakdown.subtotals;
  return {
    items: s.items,
    shipping: s.shipping,
    duty: s.duties,
    tax: s.taxes,
    countryFees,
    carrierFees,
    landed: s.landedCostTotal,
    currency,
  };
}

// ---------------------------------------------------------------------------
// Deterministic fallback estimate
//
// Used when no live provider is available (Zonos token missing or the call
// failed — e.g. local dev has no API keys). Produces a realistic, internally
// consistent landed cost so the result cards always populate. Clearly labelled
// as a demo estimate, never presented as a live customs quote.
// ---------------------------------------------------------------------------

// Demo ad-valorem duty rates keyed by HS chapter (first 2 digits). Reasonable
// order-of-magnitude values for common commercial goods — not authoritative.
const DUTY_RATE_BY_CHAPTER: Record<string, number> = {
  "22": 4.5, // beverages, spirits
  "30": 0, // pharmaceuticals
  "33": 3, // cosmetics
  "39": 5, // plastics
  "42": 8, // leather goods / bags
  "44": 3, // wood
  "48": 1, // paper
  "61": 12, // knitted apparel
  "62": 12, // woven apparel
  "64": 10, // footwear
  "71": 5.5, // jewellery
  "73": 3, // iron & steel articles
  "84": 2, // machinery
  "85": 2.5, // electronics
  "87": 2.5, // vehicles & parts
  "90": 3, // optical / medical
  "94": 4, // furniture
  "95": 0, // toys
  "97": 0, // works of art
};
const DEFAULT_DUTY_RATE = 5;

function dutyRateForHs(hs: string): number {
  const chapter = hs.replace(/\D/g, "").slice(0, 2);
  return DUTY_RATE_BY_CHAPTER[chapter] ?? DEFAULT_DUTY_RATE;
}

function isoFor(name: string): string | undefined {
  return countries.find((c) => c.name === name)?.code;
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(Math.max(n, min), max);
}

// US Merchandise Processing Fee — 0.3464% of value, clamped to the published
// formal-entry min/max (approximate 2024 figures).
function usMerchandiseProcessingFee(value: number): number {
  return clamp(value * 0.003464, 32.71, 634.62);
}

export function computeDeterministicEstimate(
  req: EstimateRequest
): DutiesResponse {
  const { shipment, items } = req;
  const currency = shipment.currency || "USD";
  const round = (n: number) => Math.round(n * 100) / 100;

  const itemsValue = items.reduce((sum, it) => sum + (it.customsValue || 0), 0);

  // Duties — per item, by HS chapter; FTA-flagged items get a preferential 0%.
  let duty = 0;
  const dutyLines: DutiesLineItem[] = items.map((it) => {
    const fta = !!it.ftaApplicable;
    const rate = fta ? 0 : dutyRateForHs(it.hsCode);
    const amount = round((it.customsValue || 0) * (rate / 100));
    duty += amount;
    return {
      label: `${it.productName || "Item"} — duty${fta ? " (FTA preferential)" : ""}`,
      description: it.hsCode || null,
      formula: fta
        ? "0% — free-trade-agreement preferential rate (verify origin)"
        : `${rate}% of ${formatMoney(it.customsValue || 0, currency)}`,
      amount,
      currency,
      type: "DUTY",
    };
  });
  duty = round(duty);

  const shipping =
    shipment.shippingCharges != null
      ? shipment.shippingCharges
      : round(clamp(itemsValue * 0.08, 18, 250));
  const insurance = shipment.insuranceCharges ?? 0;

  // Import tax (VAT / GST) on the CIF + duty base.
  const vatRate = vatRateFor(shipment.destination);
  const taxBase = itemsValue + duty + shipping + insurance;
  const tax = round(taxBase * (vatRate / 100));
  const taxLines: DutiesLineItem[] =
    vatRate > 0
      ? [
          {
            label: `${shipment.destination} import tax`,
            description: null,
            formula: `${vatRate}% of (goods + duty + freight)`,
            amount: tax,
            currency,
            type: "TAX",
          },
        ]
      : [];

  // Fees — government (country) + carrier (brokerage / handling).
  const feeLines: DutiesLineItem[] = [];
  const destIso = isoFor(shipment.destination);
  if (destIso === "US") {
    const mpf = round(usMerchandiseProcessingFee(itemsValue));
    feeLines.push({
      label: "Merchandise processing fee (MPF)",
      description: null,
      formula: "0.3464% of goods value (min/max applied)",
      amount: mpf,
      currency,
      type: "MERCHANDISE_PROCESSING_FEE",
    });
  }

  // Brokerage / disbursement — user-supplied wins, otherwise a small advancement
  // fee when duties or taxes are owed (the carrier fronts them to customs).
  const advancement = duty + tax > 0 ? round(clamp((duty + tax) * 0.02, 12, 75)) : 0;
  const brokerage =
    shipment.brokerageCharges != null ? shipment.brokerageCharges : advancement;
  if (brokerage > 0) {
    feeLines.push({
      label: "Brokerage / disbursement fee",
      description: null,
      formula:
        shipment.brokerageCharges != null
          ? "Entered by shipper"
          : "2% of duties + taxes (min applied)",
      amount: brokerage,
      currency,
      type: "BROKERAGE_FEE",
    });
  }
  if (insurance > 0) {
    feeLines.push({
      label: "Insurance",
      description: null,
      formula: "Entered by shipper",
      amount: insurance,
      currency,
      type: "INSURANCE",
    });
  }

  const feesTotal = round(feeLines.reduce((s, f) => s + f.amount, 0));
  const landed = round(itemsValue + shipping + duty + tax + feesTotal);

  const breakdown: DutiesBreakdown = {
    duties: dutyLines,
    taxes: taxLines,
    fees: feeLines,
    subtotals: {
      items: round(itemsValue),
      shipping: round(shipping),
      duties: duty,
      taxes: tax,
      fees: feesTotal,
      landedCostTotal: landed,
    },
    source: "estimate",
  };

  const effectiveRate = itemsValue > 0 ? (duty / itemsValue) * 100 : 0;

  return {
    dutyRate: `${effectiveRate.toFixed(1)}%`,
    totalDuties: round(duty + tax),
    costBreakdown: [
      { label: "Item value", amount: round(itemsValue) },
      { label: "Shipping", amount: round(shipping) },
      { label: "Duties", amount: duty },
      { label: "Taxes", amount: tax },
      { label: "Fees", amount: feesTotal },
    ],
    landedCost: landed,
    disclaimer:
      "Demo estimate based on standard tariff assumptions — not a live customs quote.",
    assumptions: [
      "Duty rates approximated by HS chapter",
      `${shipment.destination} import tax applied at ${vatRate}% on the CIF + duty base`,
      shipment.shippingCharges != null
        ? "Shipping cost entered by shipper"
        : "Shipping cost estimated",
      "Default package weight of 1kg assumed",
    ],
    breakdown,
  };
}

// ---------------------------------------------------------------------------
// Offline HS-code guess
//
// Best-effort keyword → HS map so the HS auto-suggest still does something in
// local dev (where the /api/classify call has no key and 500s). Live
// classification always takes precedence; this is only a fallback.
// ---------------------------------------------------------------------------

const HS_KEYWORDS: { re: RegExp; hsCode: string; hsDescription: string }[] = [
  { re: /\b(wine|bordeaux|merlot|cabernet)\b/i, hsCode: "2204.21", hsDescription: "Wine of fresh grapes, in containers ≤ 2 litres" },
  { re: /\b(beer|ale|lager)\b/i, hsCode: "2203.00", hsDescription: "Beer made from malt" },
  { re: /\b(t-?shirt|tee)\b/i, hsCode: "6109.10", hsDescription: "T-shirts, of cotton, knitted" },
  { re: /\b(shirt|blouse)\b/i, hsCode: "6205.20", hsDescription: "Men's shirts of cotton" },
  { re: /\b(jeans|trousers|pants)\b/i, hsCode: "6203.42", hsDescription: "Men's trousers of cotton" },
  { re: /\b(laptop|notebook computer|macbook)\b/i, hsCode: "8471.30", hsDescription: "Portable automatic data-processing machines ≤ 10 kg" },
  { re: /\b(phone|smartphone|iphone)\b/i, hsCode: "8517.13", hsDescription: "Smartphones" },
  { re: /\b(headphone|earbud|earphone)\b/i, hsCode: "8518.30", hsDescription: "Headphones and earphones" },
  { re: /\b(sneaker|shoe|footwear|boot)\b/i, hsCode: "6403.99", hsDescription: "Footwear with leather uppers" },
  { re: /\b(sunglass|eyewear)\b/i, hsCode: "9004.10", hsDescription: "Sunglasses" },
  { re: /\b(watch|wristwatch)\b/i, hsCode: "9102.11", hsDescription: "Wrist-watches, electrically operated" },
  { re: /\b(handbag|purse|bag|backpack)\b/i, hsCode: "4202.21", hsDescription: "Handbags with outer surface of leather" },
  { re: /\b(chair|table|furniture|desk)\b/i, hsCode: "9403.60", hsDescription: "Wooden furniture" },
  { re: /\b(toy|figurine|doll)\b/i, hsCode: "9503.00", hsDescription: "Toys" },
  { re: /\b(book|magazine)\b/i, hsCode: "4901.99", hsDescription: "Printed books and brochures" },
  { re: /\b(coffee)\b/i, hsCode: "0901.21", hsDescription: "Coffee, roasted, not decaffeinated" },
  { re: /\b(chocolate|cocoa)\b/i, hsCode: "1806.32", hsDescription: "Chocolate, in blocks, not filled" },
  { re: /\b(surfboard)\b/i, hsCode: "9506.29", hsDescription: "Water-sport equipment" },
  { re: /\b(bicycle|bike)\b/i, hsCode: "8712.00", hsDescription: "Bicycles, not motorised" },
  { re: /\b(umbrella)\b/i, hsCode: "6601.99", hsDescription: "Umbrellas" },
];

export function guessHsCode(
  text: string
): { hsCode: string; hsDescription: string } | null {
  for (const k of HS_KEYWORDS) {
    if (k.re.test(text)) return { hsCode: k.hsCode, hsDescription: k.hsDescription };
  }
  return null;
}
