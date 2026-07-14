import { countries } from "@/lib/countries";
import { store } from "@/lib/upload-session-store";
import type {
  ClassifyResponse,
  VisionResponse,
  DescribeResponse,
  DutiesRequest,
  DutiesResponse,
  DutiesLineItem,
  EstimateRequest,
  GreenlightRequest,
  GreenlightResponse,
  GreenlightArea,
  GreenlightVerdict,
} from "@/lib/types";
import type { ClassifyProvider } from "./types";

// Zonos uses a GraphQL API at https://api.zonos.com/graphql.
// Auth: credentialToken header, value = the secret starting with "credential_live_..."
//
// The classificationsCalculate mutation takes a batched array of
// ClassificationCalculateInput and returns HS codes. There's no separate
// vision endpoint — the same mutation accepts an imageUrl that Zonos will
// analyze alongside (or instead of) text fields.

const ZONOS_ENDPOINT = "https://api.zonos.com/graphql";

const CLASSIFY_MUTATION = `
mutation ClassifyItems($input: [ClassificationCalculateInput!]!) {
  classificationsCalculate(input: $input) {
    id
    name
    categories
    imageUrl
    hsCode {
      code
      description {
        full
      }
    }
  }
}
`;

const VALUE_ESTIMATE_MUTATION = `
mutation EstimateValue($input: [ValueEstimateInput!]!) {
  valueEstimate(input: $input) {
    id
    value
    currency
  }
}
`;

const COUNTRY_INFER_MUTATION = `
mutation InferCountry($input: [CountryOfOriginInferenceInput!]!) {
  countryOfOriginInfer(input: $input) {
    id
    countryOfOrigin
    confidenceScore
  }
}
`;

interface ZonosHsCode {
  code: string;
  description: { full: string } | null;
}

interface ZonosClassification {
  id: string;
  name: string;
  categories: string[] | null;
  imageUrl: string | null;
  hsCode: ZonosHsCode | null;
}

interface ClassifyCalculateData {
  classificationsCalculate: ZonosClassification[];
}

interface ValueEstimateData {
  valueEstimate: { id: string; value: number; currency: string }[];
}

interface CountryInferData {
  countryOfOriginInfer: { id: string; countryOfOrigin: string; confidenceScore: number }[];
}

interface GraphQLError {
  message: string;
}

async function zonosGraphql<T>(
  query: string,
  variables: Record<string, unknown>
): Promise<T> {
  const token = process.env.ZONOS_CREDENTIAL_TOKEN;
  if (!token) {
    throw new Error(
      "ZONOS_CREDENTIAL_TOKEN is not set. Add it to .env.local (locally) or to the Vercel project env vars (production)."
    );
  }

  const res = await fetch(ZONOS_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      credentialToken: token,
    },
    body: JSON.stringify({ query, variables }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Zonos HTTP ${res.status}: ${text.slice(0, 200)}`);
  }

  const json = (await res.json()) as {
    data?: T;
    errors?: GraphQLError[];
  };
  if (json.errors && json.errors.length > 0) {
    throw new Error(`Zonos GraphQL error: ${json.errors.map((e) => e.message).join("; ")}`);
  }
  if (!json.data) {
    throw new Error("Zonos returned no data");
  }
  return json.data;
}

function countryNameToIso(name?: string): string | undefined {
  if (!name) return undefined;
  const match = countries.find((c) => c.name === name);
  return match?.code;
}

function countryIsoToName(code?: string): string | undefined {
  if (!code) return undefined;
  const match = countries.find((c) => c.code === code.toUpperCase());
  return match?.name;
}

// Zonos returns HS descriptions like "Toys, games and sports requisites; parts
// and accessories thereof: ... : Surf boards". The deepest segment (after the
// final colon) is the most specific product description. Used when we classify
// from an image — Zonos echoes our input `name` back, so we derive the display
// description from the HS code instead.
function deepestHsSegment(c: ZonosClassification): string | null {
  const full = c.hsCode?.description?.full;
  if (!full) return null;
  const segments = full.split(":").map((s) => s.trim()).filter(Boolean);
  return segments[segments.length - 1] || null;
}

export const zonosProvider: ClassifyProvider = {
  async classifyText({ description, countryOfOrigin }) {
    const name = description.slice(0, 80);
    const coo = countryNameToIso(countryOfOrigin);

    // Fire classify, value estimate, and country inference in parallel.
    // Value + country are best-effort — failures don't break classification.
    const [classifyData, valueData, countryData] = await Promise.all([
      zonosGraphql<ClassifyCalculateData>(CLASSIFY_MUTATION, {
        input: [
          {
            name,
            description,
            countryOfOrigin: coo,
            configuration: { shipToCountries: ["US"] },
          },
        ],
      }),
      zonosGraphql<ValueEstimateData>(VALUE_ESTIMATE_MUTATION, {
        input: [{ name, description, currency: "USD" }],
      }).catch(() => null),
      zonosGraphql<CountryInferData>(COUNTRY_INFER_MUTATION, {
        input: [{ name, description }],
      }).catch(() => null),
    ]);

    const first = classifyData.classificationsCalculate?.[0];
    if (!first) throw new Error("Zonos returned no classification results");

    const estimatedValue = valueData?.valueEstimate?.[0]?.value;
    const countryCode = countryData?.countryOfOriginInfer?.[0]?.countryOfOrigin;

    const result: ClassifyResponse = {
      hsCode: first.hsCode?.code ?? "0000.00.00",
      hsDescription: first.hsCode?.description?.full ?? "",
      confidence: "high",
      confidenceExplanation: "Classified automatically",
      alternativeCodes: [],
      estimatedValueUSD: estimatedValue ? Math.round(estimatedValue) : undefined,
      likelyCountryOfOrigin: countryIsoToName(countryCode) ?? countryCode,
      estimatedShipmentCount: undefined,
    };

    return result;
  },

  async classifyImage({ file, baseUrl }) {
    // Zonos needs a publicly-reachable `imageUrl`, not raw bytes. We host
    // the image temporarily through our own /api/tmp-image/[id] endpoint,
    // which reads from the shared upload-session-store (Upstash Redis in
    // production, in-memory in dev). Zonos fetches the URL once, we
    // single-shot delete the session.
    //
    // Localhost caveat: Zonos's servers can't fetch http://localhost:3000,
    // so on local dev we log a warning and throw, since we can't call
    // Claude either (zero-Claude Zonos mode).
    const isLocalhost =
      !baseUrl ||
      /^https?:\/\/(localhost|127\.|192\.168\.|0\.0\.0\.0)/i.test(baseUrl);
    if (isLocalhost) {
      throw new Error(
        "Zonos vision requires a publicly reachable server. Deploy to Vercel to test image classification with Zonos."
      );
    }

    // Store the image bytes in the shared session store under a random UUID.
    const bytes = await file.arrayBuffer();
    const base64 = Buffer.from(bytes).toString("base64");
    const contentType = file.type || "image/jpeg";
    const id = crypto.randomUUID();
    await store.put(id, base64, contentType);
    const publicUrl = `${baseUrl}/api/tmp-image/${id}`;

    try {
      // Step 1: Classify the image via Zonos. We intentionally send a
      // neutral `name: "Item"` rather than something like "Product photo"
      // because Zonos echoes the name back unchanged, and any word in the
      // name can bias classification if the image analysis is ambiguous.
      // With a neutral name, Zonos classifies purely from the imageUrl.
      const classifyData = await zonosGraphql<ClassifyCalculateData>(CLASSIFY_MUTATION, {
        input: [
          {
            name: "Item",
            imageUrl: publicUrl,
            configuration: { shipToCountries: ["US"] },
          },
        ],
      });

      const first = classifyData.classificationsCalculate?.[0];
      if (!first) throw new Error("Zonos returned no classification results");

      // Build the displayed description from what Zonos actually classified
      // (the HS tariff description) rather than echoing back "Item". Prefer
      // the categories when available (short + friendly), fall back to the
      // deepest segment of the HS description (e.g. "Surf boards"), then to
      // the generic HS heading name.
      const categoryDesc =
        first.categories && first.categories.length > 0
          ? first.categories.join(", ")
          : null;
      const hsSegment = deepestHsSegment(first);
      const suggestedDescription =
        categoryDesc ?? hsSegment ?? first.hsCode?.description?.full ?? "Product";

      // Step 2: Use the classified description to estimate value + country
      const shortName = suggestedDescription.slice(0, 80);
      const [valueData, countryData] = await Promise.all([
        zonosGraphql<ValueEstimateData>(VALUE_ESTIMATE_MUTATION, {
          input: [{ name: shortName, description: suggestedDescription, currency: "USD" }],
        }).catch(() => null),
        zonosGraphql<CountryInferData>(COUNTRY_INFER_MUTATION, {
          input: [{ name: shortName, description: suggestedDescription }],
        }).catch(() => null),
      ]);

      const estimatedValue = valueData?.valueEstimate?.[0]?.value;
      const countryCode = countryData?.countryOfOriginInfer?.[0]?.countryOfOrigin;

      const result: VisionResponse = {
        suggestedDescription,
        attributes: [
          ...(first.hsCode?.code
            ? [{ label: "HS code", value: first.hsCode.code }]
            : []),
          ...(first.categories && first.categories.length > 0
            ? [{ label: "Category", value: first.categories.join(", ") }]
            : []),
        ],
        confidence: "high",
        estimatedValueUSD: estimatedValue ? Math.round(estimatedValue) : undefined,
        likelyCountryOfOrigin: countryIsoToName(countryCode) ?? countryCode,
      };

      return result;
    } finally {
      // Single-shot cleanup. The /api/tmp-image endpoint also deletes on
      // first fetch, but this covers the error path where Zonos never
      // fetched. Both deletes are safe; the second one is a no-op.
      store.delete(id).catch((e) => {
        console.error("Failed to delete Zonos tmp-image session:", e);
      });
    }
  },
};

// ---------------------------------------------------------------------------
// Classification readiness — Zonos's pre-flight description check
// (customsDescriptionValidate). Assesses whether an item description carries
// enough signal to confidently assign a 6-digit HS code, and names the
// attribute gaps ("fiber content, gender") when it doesn't. Mapped onto the
// existing DescribeResponse so the description-strength UI works unchanged.
// ---------------------------------------------------------------------------

const DESCRIPTION_VALIDATE_MUTATION = `
mutation ValidateDescription($input: CustomsDescriptionValidationInput!) {
  customsDescriptionValidate(input: $input) {
    id
    status
    missingAttributes
  }
}
`;

type ZonosValidationStatus = "READY" | "INCOMPLETE" | "UNRECOGNIZABLE";

interface DescriptionValidateData {
  customsDescriptionValidate: {
    id: string;
    status: ZonosValidationStatus;
    missingAttributes: string | null;
  };
}

// Zonos returns missingAttributes as one short phrase ("fiber content, gender
// and age group"). Split it into individual attributes for hint rendering.
function parseMissingAttributes(phrase: string | null): string[] {
  if (!phrase) return [];
  return phrase
    .split(/,|;|\band\b/i)
    .map((s) => s.trim().replace(/^\.|\.$/g, "").trim())
    .filter(Boolean);
}

export async function zonosValidateDescription(
  description: string
): Promise<DescribeResponse> {
  const data = await zonosGraphql<DescriptionValidateData>(
    DESCRIPTION_VALIDATE_MUTATION,
    {
      input: {
        name: description.slice(0, 80),
        description,
      },
    }
  );

  const result = data.customsDescriptionValidate;
  if (!result) throw new Error("Zonos returned no validation result");

  const missing = parseMissingAttributes(result.missingAttributes);
  const missingPhrase = missing.join(", ");

  switch (result.status) {
    case "READY":
      return {
        strength: "strong",
        score: 90,
        feedback:
          "This is a good item description. It clearly tells customs what your item is.",
        suggestedDescription: "",
        improvements: [],
        status: "READY",
        missingAttributes: [],
        source: "zonos",
      };
    case "INCOMPLETE":
      return {
        strength: "ok",
        score: 55,
        feedback: missingPhrase
          ? `Good start. Adding a little more detail will help your item clear customs smoothly. Missing: ${missingPhrase}.`
          : "Good start. Adding a little more detail will help your item clear customs smoothly.",
        suggestedDescription: "",
        improvements: missing.map((m) => `Add the ${m}.`),
        status: "INCOMPLETE",
        missingAttributes: missing,
        source: "zonos",
      };
    case "UNRECOGNIZABLE":
    default:
      return {
        strength: "weak",
        score: 15,
        feedback:
          "We couldn't tell what this item is. Describe what it is, what it's made of, and what it's used for.",
        suggestedDescription: "",
        improvements: [
          "Say what the item is.",
          "Say what it's made of.",
          "Say what it's used for.",
        ],
        status: "UNRECOGNIZABLE",
        missingAttributes: missing,
        source: "zonos",
      };
  }
}

// ---------------------------------------------------------------------------
// Landed cost calculation via Zonos workflow
// ---------------------------------------------------------------------------

const LANDED_COST_MUTATION = `
mutation CalculateLandedCost(
  $parties: [PartyCreateWorkflowInput!]!
  $items: [ItemCreateWorkflowInput!]!
  $landedCostConfig: LandedCostWorkFlowInput!
) {
  partyCreateWorkflow(input: $parties) { id type }
  itemCreateWorkflow(input: $items) { id amount }
  cartonizeWorkflow { id type }
  shipmentRatingCalculateWorkflow { id amount }
  landedCostCalculateWorkflow(input: $landedCostConfig) {
    id
    duties { amount currency formula description note type }
    taxes { amount currency formula description note type }
    fees { amount currency formula description note type }
    amountSubtotals {
      duties
      taxes
      fees
      items
      shipping
      landedCostTotal
    }
  }
}
`;

interface ZonosAmountSubtotals {
  duties: number;
  taxes: number;
  fees: number;
  items: number;
  shipping: number;
  landedCostTotal: number;
}

interface ZonosCostLine {
  amount: number;
  currency: string;
  formula: string;
  description: string | null;
  note: string | null;
  type: string | null;
}

interface ZonosLandedCost {
  id: string;
  duties: ZonosCostLine[];
  taxes: ZonosCostLine[];
  fees: ZonosCostLine[];
  amountSubtotals: ZonosAmountSubtotals;
}

interface LandedCostData {
  partyCreateWorkflow: unknown[];
  itemCreateWorkflow: unknown[];
  cartonizeWorkflow: unknown[];
  shipmentRatingCalculateWorkflow: unknown[];
  landedCostCalculateWorkflow: ZonosLandedCost[];
}

export async function zonosLandedCost(body: DutiesRequest): Promise<DutiesResponse> {
  const originCode = countryNameToIso(body.origin);
  const destCode = countryNameToIso(body.destination);
  const cooCode = countryNameToIso(body.countryOfOrigin) ?? originCode;

  if (!originCode || !destCode) {
    throw new Error("Could not resolve origin or destination country code");
  }

  const data = await zonosGraphql<LandedCostData>(LANDED_COST_MUTATION, {
    parties: [
      { type: "ORIGIN", location: { countryCode: originCode } },
      { type: "DESTINATION", location: { countryCode: destCode } },
    ],
    items: [
      {
        amount: body.value || 100,
        currencyCode: body.currency || "USD",
        quantity: 1,
        countryOfOrigin: cooCode,
        hsCode: body.hsCode,
        description: body.description,
        name: body.description.slice(0, 80),
        measurements: [
          { type: "WEIGHT", value: 1000, unitOfMeasure: "GRAM" },
        ],
      },
    ],
    landedCostConfig: {
      calculationMethod: "DDP_PREFERRED",
      endUse: "NOT_FOR_RESALE",
      tariffRate: "ZONOS_PREFERRED",
    },
  });

  const lc = data.landedCostCalculateWorkflow?.[0];
  if (!lc) throw new Error("Zonos returned no landed cost results");

  // Map Zonos cost lines into the rich DutiesLineItem shape used by the
  // breakdown side panel (preserves formula + statute code + type).
  const toLineItem = (
    c: ZonosCostLine,
    fallbackLabel: string
  ): DutiesLineItem => ({
    label: c.note || c.description || fallbackLabel,
    description: c.description,
    formula: c.formula,
    amount: c.amount,
    currency: c.currency,
    type: c.type,
  });

  const dutyLines = lc.duties.map((d) => toLineItem(d, "Duty"));
  const taxLines = lc.taxes.map((t) => toLineItem(t, "Tax"));
  const feeLines = lc.fees.map((f) => toLineItem(f, "Fee"));

  // Real landed cost = everything in the shipment (product + shipping +
  // import costs). Zonos's own `landedCostTotal` field only includes duties
  // + taxes + fees (import costs), which is confusing when shown next to
  // item value and shipping in the UI. We roll up the full sum here so the
  // Cost Breakdown card's math adds up and the number matches the common
  // meaning of "landed cost".
  const fullLandedCost =
    lc.amountSubtotals.items +
    lc.amountSubtotals.shipping +
    lc.amountSubtotals.duties +
    lc.amountSubtotals.taxes +
    lc.amountSubtotals.fees;

  // Build the flat cost breakdown for the existing Cost Breakdown card.
  const breakdown: { label: string; amount: number }[] = [];
  breakdown.push({ label: "Item value", amount: lc.amountSubtotals.items });
  if (lc.amountSubtotals.shipping > 0) {
    breakdown.push({ label: "Shipping (estimated)", amount: lc.amountSubtotals.shipping });
  }
  for (const d of dutyLines) breakdown.push({ label: d.label, amount: d.amount });
  for (const t of taxLines) breakdown.push({ label: t.label, amount: t.amount });
  for (const f of feeLines) breakdown.push({ label: f.label, amount: f.amount });

  // Build a human-readable duty rate string
  const dutyNotes = dutyLines
    .filter((d) => d.amount > 0)
    .map((d) => d.label)
    .join("; ");

  return {
    dutyRate: dutyNotes || "0%",
    totalDuties: lc.amountSubtotals.duties + lc.amountSubtotals.taxes,
    costBreakdown: breakdown,
    landedCost: fullLandedCost,
    disclaimer:
      "Duties and taxes are calculated from live tariff data. Shipping cost is an estimate.",
    assumptions: [
      "Default package weight of 1kg assumed",
      "Shipping rate estimated",
      "DDP (Delivered Duty Paid) preferred",
    ],
    breakdown: {
      duties: dutyLines,
      taxes: taxLines,
      fees: feeLines,
      subtotals: {
        items: lc.amountSubtotals.items,
        shipping: lc.amountSubtotals.shipping,
        duties: lc.amountSubtotals.duties,
        taxes: lc.amountSubtotals.taxes,
        fees: lc.amountSubtotals.fees,
        landedCostTotal: fullLandedCost,
      },
      source: "zonos",
    },
  };
}

// ---------------------------------------------------------------------------
// Shipment-level landed cost — the authenticated estimator. Passes ALL items
// (with real quantity, country of origin, HS code) to the same Zonos workflow,
// then layers user-supplied shipping / insurance / brokerage charges on top
// transparently (Zonos's own subtotals don't model those line items).
// ---------------------------------------------------------------------------

export async function zonosLandedCostShipment(
  req: EstimateRequest
): Promise<DutiesResponse> {
  const { shipment, items } = req;
  const currency = shipment.currency || "USD";
  const originCode = countryNameToIso(shipment.origin);
  const destCode = countryNameToIso(shipment.destination);

  if (!originCode || !destCode) {
    throw new Error("Could not resolve origin or destination country code");
  }
  if (items.length === 0) {
    throw new Error("At least one product is required");
  }

  const data = await zonosGraphql<LandedCostData>(LANDED_COST_MUTATION, {
    parties: [
      { type: "ORIGIN", location: { countryCode: originCode } },
      { type: "DESTINATION", location: { countryCode: destCode } },
    ],
    items: items.map((it) => {
      const qty = it.quantity && it.quantity > 0 ? it.quantity : 1;
      const cooCode = countryNameToIso(it.countryOfOrigin) ?? originCode;
      return {
        // Zonos `amount` is the per-unit value; the workflow multiplies by
        // quantity. We collect a line total, so divide it back out.
        amount: (it.customsValue || 0) / qty,
        currencyCode: currency,
        quantity: qty,
        countryOfOrigin: cooCode,
        hsCode: it.hsCode,
        description: it.description || it.productName,
        name: (it.productName || it.description || "Item").slice(0, 80),
        measurements: [{ type: "WEIGHT", value: 1000, unitOfMeasure: "GRAM" }],
      };
    }),
    landedCostConfig: {
      calculationMethod: "DDP_PREFERRED",
      endUse: "NOT_FOR_RESALE",
      tariffRate: "ZONOS_PREFERRED",
    },
  });

  const lc = data.landedCostCalculateWorkflow?.[0];
  if (!lc) throw new Error("Zonos returned no landed cost results");

  const toLineItem = (c: ZonosCostLine, fallbackLabel: string): DutiesLineItem => ({
    label: c.note || c.description || fallbackLabel,
    description: c.description,
    formula: c.formula,
    amount: c.amount,
    currency: c.currency,
    type: c.type,
  });

  const dutyLines = lc.duties.map((d) => toLineItem(d, "Duty"));
  const taxLines = lc.taxes.map((t) => toLineItem(t, "Tax"));
  const feeLines = lc.fees.map((f) => toLineItem(f, "Fee"));

  // Honour user-supplied shipping when provided; otherwise use Zonos's estimate.
  const shipping =
    shipment.shippingCharges != null
      ? shipment.shippingCharges
      : lc.amountSubtotals.shipping;

  // Insurance + brokerage aren't in Zonos's landed-cost subtotals — add them as
  // explicit carrier-fee lines so the totals stay transparent and add up.
  if (shipment.insuranceCharges && shipment.insuranceCharges > 0) {
    feeLines.push({
      label: "Insurance",
      description: "Entered by shipper",
      formula: null,
      amount: shipment.insuranceCharges,
      currency,
      type: "INSURANCE",
    });
  }
  if (shipment.brokerageCharges && shipment.brokerageCharges > 0) {
    feeLines.push({
      label: "Brokerage fee",
      description: "Entered by shipper",
      formula: null,
      amount: shipment.brokerageCharges,
      currency,
      type: "BROKERAGE_FEE",
    });
  }

  const feesTotal = feeLines.reduce((s, f) => s + f.amount, 0);
  const fullLandedCost =
    lc.amountSubtotals.items +
    shipping +
    lc.amountSubtotals.duties +
    lc.amountSubtotals.taxes +
    feesTotal;

  const breakdownRows: { label: string; amount: number }[] = [
    { label: "Item value", amount: lc.amountSubtotals.items },
  ];
  if (shipping > 0) breakdownRows.push({ label: "Shipping", amount: shipping });
  for (const d of dutyLines) breakdownRows.push({ label: d.label, amount: d.amount });
  for (const t of taxLines) breakdownRows.push({ label: t.label, amount: t.amount });
  for (const f of feeLines) breakdownRows.push({ label: f.label, amount: f.amount });

  const dutyNotes = dutyLines
    .filter((d) => d.amount > 0)
    .map((d) => d.label)
    .join("; ");

  const fta = items.some((it) => it.ftaApplicable);

  return {
    dutyRate: dutyNotes || "0%",
    totalDuties: lc.amountSubtotals.duties + lc.amountSubtotals.taxes,
    costBreakdown: breakdownRows,
    landedCost: fullLandedCost,
    disclaimer: "Calculated using live landed-cost data.",
    assumptions: [
      "Default package weight of 1kg per item assumed",
      shipment.shippingCharges != null
        ? "Shipping cost entered by shipper"
        : "Shipping rate estimated",
      "DDP (Delivered Duty Paid) preferred",
      ...(fta
        ? ["Free-trade-agreement preferential treatment requested — verify origin documentation"]
        : []),
    ],
    breakdown: {
      duties: dutyLines,
      taxes: taxLines,
      fees: feeLines,
      subtotals: {
        items: lc.amountSubtotals.items,
        shipping,
        duties: lc.amountSubtotals.duties,
        taxes: lc.amountSubtotals.taxes,
        fees: feesTotal,
        landedCostTotal: fullLandedCost,
      },
      source: "zonos",
    },
  };
}

// ---------------------------------------------------------------------------
// Greenlight — export readiness assessment composed from Zonos primitives.
// Zero Claude dependency. Calls classificationsCalculate, valueEstimate, and
// countryOfOriginInfer in parallel; computes risk levels deterministically
// from the declared-vs-predicted deltas, plus lane/HS heuristics for product
// restrictions and denied-party screening.
// ---------------------------------------------------------------------------

// HS chapters (first 2–4 digits) with commonly-required special paperwork or
// restrictions. Intentionally a small, auditable table — not exhaustive.
function productRestrictionRisk(hsCode: string): {
  risk: "low" | "medium" | "high";
  confidence: number;
  summary: string;
  detail: string;
} {
  const head4 = hsCode.replace(/\./g, "").slice(0, 4);
  const head2 = head4.slice(0, 2);

  // Heavily regulated — firearms, tobacco
  if (head2 === "93")
    return {
      risk: "high",
      confidence: 95,
      summary: "Firearms and weapons face strict export licensing.",
      detail:
        "HS chapter 93 covers arms and ammunition. US/EU export typically requires an ITAR or EU dual-use licence before shipment.",
    };
  if (head2 === "24")
    return {
      risk: "high",
      confidence: 92,
      summary: "Tobacco products require FDA and excise compliance.",
      detail:
        "HS chapter 24 (tobacco) is subject to FDA pre-market authorisation, state licensing, and federal excise tax.",
    };

  // Medium — permits or certifications commonly required
  if (head2 === "22")
    return {
      risk: "medium",
      confidence: 88,
      summary: "Alcoholic beverages require TTB permits and state compliance.",
      detail:
        "HS chapter 22 (beverages, spirits, and vinegar) requires TTB importer permit, COLA label approval, and compliance with destination-state distribution laws.",
    };
  if (head2 === "30")
    return {
      risk: "medium",
      confidence: 85,
      summary: "Pharmaceuticals require FDA registration and product listing.",
      detail:
        "HS chapter 30 covers pharmaceutical products. The importer of record must be FDA-registered and the product typically listed before entry.",
    };
  if (head4 === "8506" || head4 === "8507")
    return {
      risk: "medium",
      confidence: 90,
      summary: "Batteries are restricted as dangerous goods in air freight.",
      detail:
        "Lithium-ion and primary batteries are Class 9 dangerous goods. IATA packing instructions PI 965–970 and UN 38.3 test summary are required.",
    };
  if (head2 === "33")
    return {
      risk: "medium",
      confidence: 82,
      summary: "Cosmetics require FDA facility registration for US imports.",
      detail:
        "HS chapter 33 (cosmetics) requires MoCRA facility registration and product listing for US import.",
    };
  if (head2 === "28" || head2 === "29")
    return {
      risk: "medium",
      confidence: 80,
      summary: "Industrial chemicals may require EPA TSCA compliance.",
      detail:
        "HS chapters 28–29 (chemicals) may require TSCA certification and EPA notice before import to the US.",
    };

  // Low — common commercial goods with no special restrictions
  return {
    risk: "low",
    confidence: 90,
    summary: "No known special restrictions for this HS chapter.",
    detail:
      "No import licence, permit, or special documentation requirements flagged for this HS chapter on this lane.",
  };
}

// Denied-party / sanctions screening by destination country. Based on publicly
// published US/EU sanctions regimes — simplified for workshop-demo use.
function deniedPartyRisk(destinationIso: string | undefined): {
  risk: "low" | "medium" | "high";
  confidence: number;
  summary: string;
  detail: string;
} {
  const comprehensiveSanctions = ["CU", "IR", "KP", "SY"]; // Cuba, Iran, N. Korea, Syria
  const sectoralOrElevated = ["RU", "BY", "VE", "MM"]; // Russia, Belarus, Venezuela, Myanmar

  if (destinationIso && comprehensiveSanctions.includes(destinationIso))
    return {
      risk: "high",
      confidence: 98,
      summary: "Destination is under comprehensive sanctions.",
      detail:
        "Shipping to this destination is prohibited under US OFAC comprehensive sanctions. Formal OFAC review required.",
    };

  if (destinationIso && sectoralOrElevated.includes(destinationIso))
    return {
      risk: "medium",
      confidence: 92,
      summary: "Destination is subject to sectoral sanctions or elevated screening.",
      detail:
        "Sectoral or partial sanctions apply. The recipient and end-use must be screened against US/EU/UK denied-party lists before shipment.",
    };

  return {
    risk: "low",
    confidence: 95,
    summary: "Routine commercial destination with no elevated screening.",
    detail:
      "The destination country is not subject to comprehensive sanctions. Standard recipient screening still applies before creating the shipment.",
  };
}

// Compare declared vs. predicted HS codes. Exact match → low; same heading
// (first 4 digits) → medium; different heading → high.
function hsCodeMatchRisk(declared: string, predicted: string): {
  risk: "low" | "medium" | "high";
  confidence: number;
  summary: string;
  detail: string;
} {
  const d = declared.replace(/\./g, "");
  const p = predicted.replace(/\./g, "");
  if (!p) {
    return {
      risk: "medium",
      confidence: 60,
      summary: "Unable to independently predict an HS code for comparison.",
      detail:
        "Automated classification did not return a confident prediction. Verify the code against the tariff schedule manually.",
    };
  }
  if (d === p || d.slice(0, 6) === p.slice(0, 6))
    return {
      risk: "low",
      confidence: 94,
      summary: "Declared HS code matches the predicted classification.",
      detail: `We predicted ${predicted} for this description, matching the declared code to the sub-heading.`,
    };
  if (d.slice(0, 4) === p.slice(0, 4))
    return {
      risk: "medium",
      confidence: 78,
      summary: "Declared and predicted codes share a heading but differ on sub-heading.",
      detail: `We predicted ${predicted}; declared code is in the same heading (${d.slice(0, 4)}) but the sub-heading differs, which can affect duty rate.`,
    };
  return {
    risk: "high",
    confidence: 85,
    summary: "Declared code is in a different chapter than the prediction.",
    detail: `We predicted ${predicted} for this description. The declared code sits in a different tariff heading and is likely misclassified.`,
  };
}

function countryOfOriginRisk(
  declared: string | undefined,
  predicted: string | undefined,
  inferenceConfidence: number | undefined,
): {
  risk: "low" | "medium" | "high";
  confidence: number;
  summary: string;
  detail: string;
} {
  const conf =
    typeof inferenceConfidence === "number"
      ? Math.round(Math.max(0, Math.min(1, inferenceConfidence)) * 100)
      : 75;

  if (!declared && predicted)
    return {
      risk: "low",
      confidence: Math.max(70, conf),
      summary: `No country declared; Zonos inferred ${predicted}.`,
      detail: `Zonos inferred ${predicted} as the most plausible country of origin for this product.`,
    };
  if (!declared && !predicted)
    return {
      risk: "medium",
      confidence: 55,
      summary: "No country of origin available from declaration or inference.",
      detail:
        "Country of origin is required on the customs declaration. Ask the shipper to confirm the manufacturing country.",
    };
  if (declared && predicted && declared.toUpperCase() === predicted.toUpperCase())
    return {
      risk: "low",
      confidence: Math.max(85, conf),
      summary: `Declared origin ${declared} matches Zonos inference.`,
      detail: `Zonos independently inferred ${predicted}, matching the declared country of origin.`,
    };
  if (declared && predicted)
    return {
      risk: "medium",
      confidence: Math.max(65, conf),
      summary: `Declared ${declared} differs from Zonos-inferred ${predicted}.`,
      detail: `Zonos inferred ${predicted} as the most likely origin, but the declared country is ${declared}. Verify the supplier's country of manufacture.`,
    };
  return {
    risk: "low",
    confidence: 75,
    summary: `Declared origin: ${declared}.`,
    detail: "No independent inference was available to compare against the declared origin.",
  };
}

function customsValueRisk(
  declaredValue: number,
  predictedValue: number | undefined,
  currency: string,
): {
  risk: "low" | "medium" | "high";
  confidence: number;
  summary: string;
  detail: string;
  declared: string;
  predicted: string;
} {
  const declaredStr = `${currency} ${declaredValue.toLocaleString("en-US")}`;
  if (!predictedValue || predictedValue <= 0)
    return {
      risk: "low",
      confidence: 60,
      summary: "No independent market-value estimate available.",
      detail:
        "No value estimate was returned for this description. Verify the declared value against supplier invoices.",
      declared: declaredStr,
      predicted: "—",
    };

  const low = Math.round(predictedValue * 0.6);
  const high = Math.round(predictedValue * 1.4);
  const predictedStr = `${currency} ${low.toLocaleString("en-US")}–${high.toLocaleString("en-US")}`;

  if (declaredValue >= low && declaredValue <= high)
    return {
      risk: "low",
      confidence: 88,
      summary: "Declared value is within the expected market range.",
      detail: `Zonos estimates a typical market value of ${predictedStr} for this item. The declared value is inside that range.`,
      declared: declaredStr,
      predicted: predictedStr,
    };

  const ratio = declaredValue / predictedValue;
  if (ratio < 0.6 && ratio >= 0.25)
    return {
      risk: "medium",
      confidence: 80,
      summary: "Declared value is meaningfully below expected market value.",
      detail: `Zonos estimates ${predictedStr}. The declared value is below the lower bound, which can trigger undervaluation review at customs.`,
      declared: declaredStr,
      predicted: predictedStr,
    };
  if (ratio < 0.25)
    return {
      risk: "high",
      confidence: 90,
      summary: "Declared value is far below expected market value.",
      detail: `Zonos estimates ${predictedStr}. Declared value is less than a quarter of the low end — strong undervaluation flag.`,
      declared: declaredStr,
      predicted: predictedStr,
    };
  if (ratio > 1.4 && ratio <= 2.5)
    return {
      risk: "medium",
      confidence: 78,
      summary: "Declared value is above expected market value.",
      detail: `Zonos estimates ${predictedStr}. Declared value exceeds the upper bound — verify the invoice to avoid overpaying duty.`,
      declared: declaredStr,
      predicted: predictedStr,
    };
  return {
    risk: "high",
    confidence: 85,
    summary: "Declared value is far above expected market value.",
    detail: `Zonos estimates ${predictedStr}. Declared value is more than 2.5× the upper bound — verify the invoice.`,
    declared: declaredStr,
    predicted: predictedStr,
  };
}

function rollUpVerdict(areas: GreenlightArea[]): {
  verdict: GreenlightVerdict;
  overallConfidence: number;
  summary: string;
} {
  const hasHigh = areas.some((a) => a.risk === "high");
  const hasMedium = areas.some((a) => a.risk === "medium");
  const overallConfidence = Math.min(...areas.map((a) => a.confidence));
  if (hasHigh)
    return {
      verdict: "doNotShip",
      overallConfidence,
      summary: "One or more checks indicate high risk. Resolve before shipping.",
    };
  if (hasMedium)
    return {
      verdict: "reviewRecommended",
      overallConfidence,
      summary: "Shipment is likely ready but at least one area needs review.",
    };
  return {
    verdict: "readyToExport",
    overallConfidence,
    summary: "All checks pass. Shipment is ready for export.",
  };
}

export async function zonosGreenlight(
  body: GreenlightRequest,
): Promise<GreenlightResponse> {
  const name = body.description.slice(0, 80);
  const declaredCooIso = countryNameToIso(body.countryOfOrigin);
  const destinationIso = countryNameToIso(body.destination);

  // Fire three Zonos GraphQL calls in parallel. Value + country inference
  // are best-effort — if either fails, we fall back to partial-data paths.
  const [classifyData, valueData, countryData] = await Promise.all([
    zonosGraphql<ClassifyCalculateData>(CLASSIFY_MUTATION, {
      input: [
        {
          name,
          description: body.description,
          countryOfOrigin: declaredCooIso,
          configuration: {
            shipToCountries: [destinationIso ?? "US"],
          },
        },
      ],
    }).catch(() => null),
    zonosGraphql<ValueEstimateData>(VALUE_ESTIMATE_MUTATION, {
      input: [{ name, description: body.description, currency: body.currency || "USD" }],
    }).catch(() => null),
    zonosGraphql<CountryInferData>(COUNTRY_INFER_MUTATION, {
      input: [{ name, description: body.description }],
    }).catch(() => null),
  ]);

  const predictedHs = classifyData?.classificationsCalculate?.[0]?.hsCode?.code ?? "";
  const predictedValue = valueData?.valueEstimate?.[0]?.value;
  const predictedCooIso = countryData?.countryOfOriginInfer?.[0]?.countryOfOrigin;
  const cooConfidence = countryData?.countryOfOriginInfer?.[0]?.confidenceScore;
  const predictedCooName = countryIsoToName(predictedCooIso) ?? predictedCooIso;

  // Area 1 — HS code match
  const hs = hsCodeMatchRisk(body.hsCode, predictedHs);

  // Area 2 — Country of origin
  const coo = countryOfOriginRisk(body.countryOfOrigin, predictedCooName, cooConfidence);

  // Area 3 — Customs value
  const val = customsValueRisk(body.value, predictedValue, body.currency || "USD");

  // Area 4 — Product restrictions
  const restr = productRestrictionRisk(body.hsCode);

  // Area 5 — Denied-party screening
  const denied = deniedPartyRisk(destinationIso);

  const areas: GreenlightArea[] = [
    {
      id: "hsCodeMatch",
      label: "HS code match",
      risk: hs.risk,
      confidence: hs.confidence,
      summary: hs.summary,
      detail: hs.detail,
      declared: body.hsCode,
      predicted: predictedHs || "—",
    },
    {
      id: "countryOfOrigin",
      label: "Country of origin",
      risk: coo.risk,
      confidence: coo.confidence,
      summary: coo.summary,
      detail: coo.detail,
      declared: body.countryOfOrigin || "Not declared",
      predicted: predictedCooName || "—",
    },
    {
      id: "customsValue",
      label: "Customs value",
      risk: val.risk,
      confidence: val.confidence,
      summary: val.summary,
      detail: val.detail,
      declared: val.declared,
      predicted: val.predicted,
    },
    {
      id: "productRestrictions",
      label: "Product restrictions",
      risk: restr.risk,
      confidence: restr.confidence,
      summary: restr.summary,
      detail: restr.detail,
    },
    {
      id: "deniedParty",
      label: "Denied-party screening",
      risk: denied.risk,
      confidence: denied.confidence,
      summary: denied.summary,
      detail: denied.detail,
    },
  ];

  const roll = rollUpVerdict(areas);

  return {
    verdict: roll.verdict,
    overallConfidence: roll.overallConfidence,
    summary: roll.summary,
    areas,
    disclaimer:
      "Greenlight composes classification, value-estimate, and country-inference checks with lane restriction and sanctions rules. For regulated goods, consult a licensed customs broker.",
  };
}

// ---------------------------------------------------------------------------
// HS code lookup via Zonos `hsCodeFragments` query
// ---------------------------------------------------------------------------

const HS_CODE_FRAGMENTS_QUERY = `
query HsCodeLookup($filter: HsCodeFragmentsFilter!) {
  hsCodeFragments(filter: $filter) {
    code
    description
    type
  }
}
`;

interface HsCodeFragment {
  code: string;
  description: string;
  type: "CHAPTER" | "HEADING" | "SUBHEADING" | "TARIFF";
}

interface HsCodeFragmentsData {
  hsCodeFragments: HsCodeFragment[];
}

export async function zonosLookupHsCode(
  rawHsCode: string
): Promise<ClassifyResponse> {
  // Normalize: strip whitespace, keep dots
  const hsCode = rawHsCode.trim();

  const data = await zonosGraphql<HsCodeFragmentsData>(
    HS_CODE_FRAGMENTS_QUERY,
    { filter: { country: "US", partialCode: hsCode } }
  );

  const fragments = data.hsCodeFragments ?? [];
  if (fragments.length === 0) {
    throw new Error(`No HS code matches found for "${hsCode}"`);
  }

  // Find the best match:
  // 1. Exact match on the input code
  // 2. Most specific non-tariff entry that exactly matches (e.g. "2204.21" → SUBHEADING)
  // 3. First TARIFF-level entry (deepest detail)
  // 4. Deepest entry by code length
  const normalizedInput = hsCode.replace(/\./g, "");
  const exactMatch = fragments.find(
    (f) => f.code.replace(/\./g, "") === normalizedInput
  );
  const primary =
    exactMatch ??
    fragments.find((f) => f.type === "SUBHEADING") ??
    fragments.find((f) => f.type === "TARIFF") ??
    fragments[fragments.length - 1];

  // Alternative codes are the TARIFF-level entries (up to 5), excluding the
  // primary match. These give the user useful detail if the entered code
  // was a prefix.
  const alternatives = fragments
    .filter((f) => f.type === "TARIFF" && f.code !== primary.code)
    .slice(0, 5)
    .map((f) => ({
      hsCode: f.code,
      description: f.description,
      reason: "Sub-tariff under the same heading",
    }));

  return {
    hsCode: primary.code,
    hsDescription: primary.description,
    confidence: "high",
    confidenceExplanation: `Zonos HS tariff lookup (${primary.type.toLowerCase()})`,
    alternativeCodes: alternatives,
    estimatedValueUSD: undefined,
    likelyCountryOfOrigin: undefined,
    estimatedShipmentCount: undefined,
  };
}
