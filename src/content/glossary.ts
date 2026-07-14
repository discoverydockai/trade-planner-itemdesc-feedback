/**
 * Single source of truth for the educational glossary.
 *
 * Each entry powers an inline <GlossaryTerm> popover and maps to a longer-form
 * Learn article at src/content/learn/{learnMoreSlug}.mdx. To add a term:
 *   1. add an entry here
 *   2. create src/content/learn/{slug}.mdx
 *   3. register the slug in src/content/learn/registry.ts
 */

export interface GlossaryEntry {
  /** Stable key, also used as the explicit `id` prop on <GlossaryTerm>. */
  id: string;
  /** Canonical display term. */
  term: string;
  /** Alternate spellings/phrasings matched by <Glossarize> in dynamic text. */
  aliases: string[];
  /** 1-2 sentence definition shown inside the popover. */
  shortDefinition: string;
  /** Maps to src/content/learn/{slug}.mdx and the drawer anchor id. */
  learnMoreSlug: string;
}

export const glossary: GlossaryEntry[] = [
  {
    id: "hs-code",
    term: "HS code",
    aliases: [
      "Harmonized System code",
      "Harmonized code",
      "HS classification",
      "HS codes",
    ],
    shortDefinition:
      "A standardized numerical code that classifies a product for customs. It determines the duty rate and which rules apply to your shipment.",
    learnMoreSlug: "hs-code",
  },
  {
    id: "duty-rate",
    term: "Duty rate",
    aliases: ["duty", "duties", "import duty", "customs duty"],
    shortDefinition:
      "The percentage a destination country charges on an imported good's value. It is set by the product's HS code and where it ships from and to.",
    learnMoreSlug: "duty-rate",
  },
  {
    id: "commercial-invoice",
    term: "Commercial invoice",
    aliases: ["commercial invoices"],
    shortDefinition:
      "The core customs document describing what is shipped, its value, and the parties involved. Customs uses it to assess duties and taxes.",
    learnMoreSlug: "commercial-invoice",
  },
  {
    id: "country-of-origin",
    term: "Country of origin",
    aliases: ["countries of origin"],
    shortDefinition:
      "The country where a product was made or substantially transformed — not necessarily where it ships from. It affects duty rates and trade-agreement eligibility.",
    learnMoreSlug: "country-of-origin",
  },
  {
    id: "landed-cost",
    term: "Landed cost",
    aliases: ["landed costs", "total landed cost"],
    shortDefinition:
      "The full cost of getting a product to its destination: item price plus shipping, duties, taxes, and fees.",
    learnMoreSlug: "landed-cost",
  },
  {
    id: "packing-list",
    term: "Packing list",
    aliases: ["packing lists"],
    shortDefinition:
      "An itemized document listing the contents, weights, and dimensions of a shipment. It complements the commercial invoice and helps customs and carriers verify the load.",
    learnMoreSlug: "packing-list",
  },
  {
    id: "bill-of-lading",
    term: "Bill of Lading",
    aliases: ["bills of lading", "Air Waybill", "air waybills", "waybill"],
    shortDefinition:
      "The carrier's contract and receipt for a shipment — a Bill of Lading for ocean freight, an Air Waybill for air freight.",
    learnMoreSlug: "bill-of-lading",
  },
  {
    id: "customs-broker",
    term: "Customs broker",
    aliases: ["customs brokers", "licensed customs broker"],
    shortDefinition:
      "A licensed specialist who files customs paperwork on an importer's behalf, helping clear goods quickly and stay compliant.",
    learnMoreSlug: "customs-broker",
  },
];

/** Lowercased term/alias -> entry, built once for fast lookups. */
export const glossaryLookup: Map<string, GlossaryEntry> = (() => {
  const map = new Map<string, GlossaryEntry>();
  for (const entry of glossary) {
    map.set(entry.term.toLowerCase(), entry);
    for (const alias of entry.aliases) {
      map.set(alias.toLowerCase(), entry);
    }
  }
  return map;
})();

/** Look up an entry by its id. */
export function getGlossaryEntry(id: string): GlossaryEntry | undefined {
  return glossary.find((e) => e.id === id);
}

/** Look up an entry by a term or alias (case-insensitive). */
export function findGlossaryEntry(text: string): GlossaryEntry | undefined {
  return glossaryLookup.get(text.trim().toLowerCase());
}
