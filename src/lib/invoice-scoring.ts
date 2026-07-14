import type {
  InvoiceAssessment,
  InvoiceAssessmentKey,
  InvoiceFieldStatus,
} from "./types";

// Weighting for the 0–100 invoice health score. Higher weight = customs cares
// more if the field is missing or weak. Tune freely.
export const FIELD_WEIGHTS: Record<InvoiceAssessmentKey, number> = {
  lineItemDescriptions: 20,
  lineItemHsCodes: 18,
  valuePresence: 14,
  lineItemCountriesOfOrigin: 10,
  shipper: 8,
  recipient: 8,
  reasonForExport: 6,
  incoterms: 5,
  lineItemQuantities: 4,
  invoiceNumber: 3,
  invoiceDate: 2,
  shipperSignature: 2,
};

const STATUS_MULTIPLIER: Record<InvoiceFieldStatus, number> = {
  good: 1,
  weak: 0.5,
  missing: 0,
};

export const FIELD_LABELS: Record<InvoiceAssessmentKey, string> = {
  shipper: "Shipper",
  recipient: "Recipient",
  lineItemDescriptions: "Item descriptions",
  lineItemHsCodes: "HS codes",
  lineItemCountriesOfOrigin: "Country of origin (per item)",
  lineItemQuantities: "Item quantities",
  valuePresence: "Declared value",
  reasonForExport: "Reason for export",
  incoterms: "Incoterms",
  invoiceDate: "Invoice date",
  invoiceNumber: "Invoice number",
  shipperSignature: "Shipper signature",
};

export interface InvoiceScore {
  score: number;
  verdict: string;
}

export function computeInvoiceScore(assessment: InvoiceAssessment): InvoiceScore {
  const keys = Object.keys(FIELD_WEIGHTS) as InvoiceAssessmentKey[];
  const totalWeight = keys.reduce((sum, k) => sum + FIELD_WEIGHTS[k], 0);
  const earned = keys.reduce((sum, k) => {
    const status = assessment[k]?.status ?? "missing";
    return sum + FIELD_WEIGHTS[k] * STATUS_MULTIPLIER[status];
  }, 0);
  const score = Math.round((earned / totalWeight) * 100);
  return { score, verdict: verdictFor(score) };
}

function verdictFor(score: number): string {
  if (score >= 85) return "Looks customs-ready. A couple of small things to confirm.";
  if (score >= 60)
    return "Most of the key information is here. A few items need attention before customs.";
  if (score >= 30)
    return "Several important fields are missing or weak. Address these before shipping.";
  return "This invoice is not ready. Major fields are missing.";
}
