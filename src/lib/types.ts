// HS Classification
export interface ClassifyRequest {
  description: string;
  countryOfOrigin?: string;
}

export interface ClassifyResponse {
  hsCode: string;
  hsDescription: string;
  confidence: "high" | "medium" | "low";
  confidenceExplanation: string;
  alternativeCodes: { hsCode: string; description: string; reason: string }[];
  estimatedValueUSD?: number;
  likelyCountryOfOrigin?: string;
  estimatedShipmentCount?: number;
}

// Description Strength
export interface DescribeRequest {
  description: string;
}

// Raw Zonos customsDescriptionValidate status; the feedback card keys off
// this rather than the legacy strength field.
export type DescriptionStatus = "READY" | "INCOMPLETE" | "UNRECOGNIZABLE";

export interface DescribeResponse {
  strength: "strong" | "ok" | "weak";
  score: number;
  feedback: string;
  suggestedDescription: string;
  improvements: string[];
  status?: DescriptionStatus;
  // Zonos classification-readiness extras. `missingAttributes` is the parsed
  // list of attribute gaps (e.g. ["fiber content", "gender"]) rendered as
  // hints; absent on Claude responses. `source` marks which engine produced
  // the assessment ("sample" = local no-key fallback).
  missingAttributes?: string[];
  source?: "claude" | "zonos" | "sample";
}

// Duties & Taxes
export interface DutiesRequest {
  description: string;
  hsCode: string;
  origin: string;
  destination: string;
  value: number;
  currency: string;
  countryOfOrigin?: string;
}

// Rich audit-trail line item (Zonos exposes formula + statute code per line)
export interface DutiesLineItem {
  label: string; // human-readable name (e.g. "US 10% Section 122 Tariff")
  description?: string | null; // statute code / machine identifier (e.g. "US_SEC122_10PCT")
  formula?: string | null; // calculation rule (e.g. "10 % cost")
  amount: number;
  currency: string;
  type?: string | null; // category enum (ITEM, COUNTRY, ADVANCEMENT, CURRENCY_CONVERSION_FEE, BROKERAGE_FEE, ...)
}

export interface DutiesBreakdown {
  duties: DutiesLineItem[];
  taxes: DutiesLineItem[];
  fees: DutiesLineItem[];
  subtotals: {
    items: number;
    shipping: number;
    duties: number;
    taxes: number;
    fees: number;
    landedCostTotal: number;
  };
  // "estimate" = deterministic demo fallback (no live provider available).
  source: "zonos" | "claude" | "estimate";
}

export interface DutiesResponse {
  dutyRate: string;
  totalDuties: number;
  costBreakdown: { label: string; amount: number }[];
  landedCost: number;
  disclaimer: string;
  assumptions: string[];
  breakdown?: DutiesBreakdown; // populated when rich audit-trail data is available
}

// Document Recommendations
export interface DocumentsRequest {
  origin: string;
  destination: string;
  hsCode: string;
  description: string;
}

export interface DocumentsResponse {
  requiredDocuments: {
    name: string;
    description: string;
    whyNeeded: string;
    formUrl?: string;
  }[];
  additionalNotes: string;
}

// Vision / Image Upload
export interface VisionResponse {
  suggestedDescription: string;
  attributes: { label: string; value: string }[];
  confidence: "high" | "medium" | "low";
  estimatedValueUSD?: number;
  likelyCountryOfOrigin?: string;
}

// URL Scrape
export interface ScrapeResponse {
  description: string;
  estimatedValueUSD?: number;
  likelyCountryOfOrigin?: string;
  attributes: { label: string; value: string }[];
}

// Greenlight — Zonos-style pre-clearance export readiness assessment
export type GreenlightVerdict = "readyToExport" | "reviewRecommended" | "doNotShip";
export type GreenlightRisk = "low" | "medium" | "high";

export type GreenlightAreaId =
  | "hsCodeMatch"
  | "countryOfOrigin"
  | "customsValue"
  | "productRestrictions"
  | "deniedParty";

export interface GreenlightArea {
  id: GreenlightAreaId;
  label: string;
  risk: GreenlightRisk;
  confidence: number;
  summary: string;
  detail?: string;
  declared?: string;
  predicted?: string;
}

export interface GreenlightRequest {
  description: string;
  hsCode: string;
  countryOfOrigin?: string;
  origin: string;
  destination: string;
  value: number;
  currency: string;
}

export interface GreenlightResponse {
  verdict: GreenlightVerdict;
  overallConfidence: number;
  summary: string;
  areas: GreenlightArea[];
  disclaimer: string;
}

// Invoice Health Check
export type InvoiceFieldStatus = "good" | "weak" | "missing";

export interface InvoiceFieldAssessment {
  status: InvoiceFieldStatus;
  reason: string;
}

export interface InvoiceLineItem {
  description?: string;
  quantity?: number;
  unitValue?: number;
  currency?: string;
  countryOfOrigin?: string;
  hsCode?: string;
}

export interface InvoiceExtracted {
  shipper: { name?: string; address?: string; country?: string };
  recipient: { name?: string; address?: string; country?: string };
  lineItems: InvoiceLineItem[];
  totalDeclaredValue?: number;
  totalCurrency?: string;
  reasonForExport?: string;
  incoterms?: string;
  invoiceDate?: string;
  invoiceNumber?: string;
  shipperSignaturePresent?: boolean;
}

export type InvoiceAssessmentKey =
  | "shipper"
  | "recipient"
  | "lineItemDescriptions"
  | "lineItemHsCodes"
  | "lineItemCountriesOfOrigin"
  | "lineItemQuantities"
  | "valuePresence"
  | "reasonForExport"
  | "incoterms"
  | "invoiceDate"
  | "invoiceNumber"
  | "shipperSignature";

export type InvoiceAssessment = Record<
  InvoiceAssessmentKey,
  InvoiceFieldAssessment
>;

export interface InvoiceCheckSuccess {
  unreadable?: false;
  extracted: InvoiceExtracted;
  assessment: InvoiceAssessment;
  issuesSummary: Array<{ field: InvoiceAssessmentKey; suggestion: string }>;
}

export interface InvoiceCheckUnreadable {
  unreadable: true;
  message: string;
}

export type InvoiceCheckResponse = InvoiceCheckSuccess | InvoiceCheckUnreadable;

// Multi-commodity output (Concepts A + B)
export interface CommodityResult {
  id: number;
  description: string;
  hsCode: string;
  hsDescription?: string;
  origin: string;
  value: number;
  currency: string;
  dutyRate: number;
  duty: number;
  vat: number;
  itemTotal: number;
  documentKeys: string[];
  classifyLoading?: boolean;
  dutiesLoading?: boolean;
}

export interface ShipmentTotals {
  itemsValue: number;
  duty: number;
  vat: number;
  landed: number;
  effectiveRate: number;
  currency: string;
}

export interface CommodityDocument {
  key: string;
  name: string;
  short: string;
  required: boolean;
  triggeredByIds: number[];
  formUrl?: string;
}

export interface MultiCommodityResult {
  items: CommodityResult[];
  totals: ShipmentTotals;
  documents: CommodityDocument[];
  destination: string;
  vatRate: number;
}

// ---------------------------------------------------------------------------
// Authenticated "Global Ready" Duty & Tax Estimator
// ---------------------------------------------------------------------------

// Demo-grade signed-in user. Stored client-side only (localStorage) — there is
// no real credential auth in this workshop demo.
export interface AuthUser {
  email: string;
  name?: string;
  company?: string;
}

// Step 1 — Shipment information (PRD). Origin/destination/currency required;
// the rest are optional refinements.
export interface EstimateShipment {
  origin: string; // country name (matches `countries` list)
  destination: string; // country name
  currency: string; // ISO code, e.g. "USD"
  shipmentDate?: string; // ISO date string
  shippingCharges?: number;
  insuranceCharges?: number;
  brokerageCharges?: number;
}

// Step 2 — Product information (PRD). v1 collects a single product, but the
// request models items as an array so multi-product is an easy extension.
export interface EstimateItem {
  productName: string;
  description?: string;
  hsCode: string;
  customsValue: number; // total declared value of the line, in shipment currency
  countryOfOrigin: string; // country name
  quantity: number;
  unitOfMeasure: string; // e.g. "EACH", "KG"
  ftaApplicable?: boolean;
}

export interface EstimateRequest {
  shipment: EstimateShipment;
  items: EstimateItem[];
}

// The estimator reuses the existing DutiesResponse/DutiesBreakdown shape so the
// BreakdownSheet and duties-format helpers work unchanged.
export type EstimateResponse = DutiesResponse;

// Shipment ticker stream
export interface StreamShipment {
  from: string;
  fromFlag?: string;
  to: string;
  toFlag?: string;
  product: string;
}
