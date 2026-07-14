import type { InvoiceAssessmentKey } from "./types";

export type AnnotationZone =
  | "header"
  | "shipperBlock"
  | "recipientBlock"
  | "lineItemsTable"
  | "totals"
  | "footer";

export interface NormalizedBounds {
  x: number; // 0–1, top-left
  y: number; // 0–1, top-left
  width: number; // 0–1
  height: number; // 0–1
}

export type FieldAnnotation =
  | {
      field: InvoiceAssessmentKey;
      kind: "located";
      bounds: NormalizedBounds;
      confidence: "high" | "low";
    }
  | {
      field: InvoiceAssessmentKey;
      kind: "zone";
      zone: AnnotationZone;
    };

export interface InvoiceAnnotateSuccess {
  imageWidth: number;
  imageHeight: number;
  annotations: FieldAnnotation[];
}

export interface InvoiceAnnotateError {
  error: string;
}

export type InvoiceAnnotateResponse =
  | InvoiceAnnotateSuccess
  | InvoiceAnnotateError;

// Fallback zone for each assessment key. Used when a located annotation's
// confidence is low (or bounds are nonsensical) and the client demotes it
// to a zone annotation.
export const DEFAULT_ZONE_FOR_FIELD: Record<
  InvoiceAssessmentKey,
  AnnotationZone
> = {
  shipper: "shipperBlock",
  recipient: "recipientBlock",
  lineItemDescriptions: "lineItemsTable",
  lineItemHsCodes: "lineItemsTable",
  lineItemCountriesOfOrigin: "lineItemsTable",
  lineItemQuantities: "lineItemsTable",
  valuePresence: "totals",
  reasonForExport: "header",
  incoterms: "totals",
  invoiceDate: "header",
  invoiceNumber: "header",
  shipperSignature: "footer",
};

// Fixed REGION rectangles (normalized 0–1) for each zone on a typical
// commercial invoice. Missing fields highlight one of these regions rather
// than a precise point, which is the core design-for-imprecision move: a
// believable region in roughly the right place always reads correctly, and
// it needs no model coordinates at all. Deliberate approximations.
export const ZONE_RECTS: Record<AnnotationZone, NormalizedBounds> = {
  header: { x: 0.04, y: 0.03, width: 0.92, height: 0.16 },
  shipperBlock: { x: 0.04, y: 0.2, width: 0.46, height: 0.17 },
  recipientBlock: { x: 0.5, y: 0.2, width: 0.46, height: 0.17 },
  lineItemsTable: { x: 0.04, y: 0.4, width: 0.92, height: 0.32 },
  totals: { x: 0.5, y: 0.74, width: 0.46, height: 0.14 },
  footer: { x: 0.04, y: 0.9, width: 0.92, height: 0.08 },
};

export const ZONE_LABELS: Record<AnnotationZone, string> = {
  header: "header",
  shipperBlock: "shipper block",
  recipientBlock: "recipient block",
  lineItemsTable: "line-items table",
  totals: "totals area",
  footer: "footer",
};

/**
 * Bounds are usable when every value is in [0, 1] and width/height are > 0.
 * Slight overshoot (e.g. 1.02) is forgiven by clamping; large overshoots
 * are treated as unusable.
 */
export function isUsableBounds(b: NormalizedBounds | undefined | null): b is NormalizedBounds {
  if (!b) return false;
  const ok = (n: number) => Number.isFinite(n) && n >= -0.05 && n <= 1.05;
  return (
    ok(b.x) &&
    ok(b.y) &&
    ok(b.width) &&
    ok(b.height) &&
    b.width > 0.005 &&
    b.height > 0.005
  );
}
