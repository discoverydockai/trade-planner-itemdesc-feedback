"use client";

import * as React from "react";
import { findGlossaryEntry, glossary } from "@/content/glossary";
import { GlossaryTerm } from "./glossary-term";

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// All terms + aliases, longest first so multi-word terms win over substrings.
const allMatchStrings: string[] = glossary
  .flatMap((e) => [e.term, ...e.aliases])
  .sort((a, b) => b.length - a.length);

const matchPattern = new RegExp(
  `\\b(${allMatchStrings.map(escapeRegExp).join("|")})\\b`,
  "gi"
);

/**
 * Wraps any glossary term/alias found inside an API-provided string (e.g. a
 * document name) with an inline <GlossaryTerm>. Each glossary entry is wrapped
 * at most once per string; unknown text is left untouched.
 */
export function Glossarize({ text }: { text: string }): React.ReactElement {
  const nodes: React.ReactNode[] = [];
  const usedEntryIds = new Set<string>();
  let lastIndex = 0;

  matchPattern.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = matchPattern.exec(text)) !== null) {
    const matchedText = match[0];
    const entry = findGlossaryEntry(matchedText);

    // Skip unknown matches and entries already wrapped in this string.
    if (!entry || usedEntryIds.has(entry.id)) continue;
    usedEntryIds.add(entry.id);

    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    nodes.push(
      <GlossaryTerm key={`${entry.id}-${match.index}`} id={entry.id}>
        {matchedText}
      </GlossaryTerm>
    );
    lastIndex = match.index + matchedText.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return <>{nodes}</>;
}
