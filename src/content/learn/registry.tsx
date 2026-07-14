import type { ComponentType } from "react";

import * as hsCode from "./hs-code.mdx";
import * as dutyRate from "./duty-rate.mdx";
import * as commercialInvoice from "./commercial-invoice.mdx";
import * as countryOfOrigin from "./country-of-origin.mdx";
import * as landedCost from "./landed-cost.mdx";
import * as packingList from "./packing-list.mdx";
import * as billOfLading from "./bill-of-lading.mdx";
import * as customsBroker from "./customs-broker.mdx";

/** Frontmatter shape for a Learn article. All fields optional. */
export interface LearnFrontmatter {
  relatedTopics?: string[];
  lastUpdated?: string;
  reviewStatus?: "draft" | "reviewed";
}

export interface LearnArticleEntry {
  Component: ComponentType;
  frontmatter: LearnFrontmatter;
}

type LearnModule = { default: ComponentType; frontmatter?: LearnFrontmatter };

function entry(mod: LearnModule): LearnArticleEntry {
  return { Component: mod.default, frontmatter: mod.frontmatter ?? {} };
}

/**
 * Static slug -> Learn article map. Imported eagerly so each article's
 * frontmatter is available alongside its compiled component.
 */
export const learnArticles: Record<string, LearnArticleEntry> = {
  "hs-code": entry(hsCode),
  "duty-rate": entry(dutyRate),
  "commercial-invoice": entry(commercialInvoice),
  "country-of-origin": entry(countryOfOrigin),
  "landed-cost": entry(landedCost),
  "packing-list": entry(packingList),
  "bill-of-lading": entry(billOfLading),
  "customs-broker": entry(customsBroker),
};
