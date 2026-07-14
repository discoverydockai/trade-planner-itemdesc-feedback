// Original draft — pending SME review. Not adapted from a fedex.com source page.

export interface MicroExplanation {
  /** Stable key, used as the `topicId` prop on <InlineMicroExplanation>. */
  id: string;
  /** Glanceable context, under 20 words, plain language. */
  text: string;
  reviewStatus: "draft";
}

export const microExplanations: MicroExplanation[] = [
  {
    id: "hs-code",
    text: "Matched from your description. This code determines your duties and required documents.",
    reviewStatus: "draft",
  },
  {
    id: "duty-rate",
    text: "Calculated from the HS code and destination country. Paid by the recipient unless you choose otherwise.",
    reviewStatus: "draft",
  },
  {
    id: "required-documents",
    text: "Determined by the HS code, destination, and shipment value. Each one helps customs clear your package.",
    reviewStatus: "draft",
  },
  {
    id: "country-of-origin",
    text: "Where the item was made, not where it ships from. Affects duties and trade agreements.",
    reviewStatus: "draft",
  },
  {
    id: "landed-cost",
    text: "What the recipient pays in total: item value, shipping, duties, and taxes.",
    reviewStatus: "draft",
  },
];

const microExplanationLookup = new Map(
  microExplanations.map((entry) => [entry.id, entry])
);

export function getMicroExplanation(id: string): MicroExplanation | undefined {
  return microExplanationLookup.get(id);
}
