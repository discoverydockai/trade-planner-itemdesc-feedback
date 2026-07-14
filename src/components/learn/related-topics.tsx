"use client";

import { ArrowRight } from "lucide-react";
import { getGlossaryEntry } from "@/content/glossary";
import { useLearn } from "@/lib/learn-context";

/** "Related" cards linking to other Learn articles. */
export function RelatedTopics({ slugs }: { slugs?: string[] }) {
  const { openLearn } = useLearn();

  const entries = (slugs ?? [])
    .map((slug) => getGlossaryEntry(slug))
    .filter((e): e is NonNullable<typeof e> => Boolean(e));

  if (entries.length === 0) return null;

  return (
    <section className="mt-6">
      <h3 className="mb-2 text-sm font-semibold text-text-primary">Related</h3>
      <ul className="space-y-2">
        {entries.map((entry) => (
          <li key={entry.id}>
            <button
              type="button"
              onClick={() => openLearn(entry.learnMoreSlug)}
              className="group flex w-full items-start gap-2 rounded-lg border border-surface-border bg-white p-3 text-left transition-colors hover:border-fedex-purple"
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold text-text-primary">
                  {entry.term}
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-text-secondary">
                  {entry.shortDefinition}
                </p>
              </div>
              <ArrowRight
                className="mt-0.5 h-4 w-4 shrink-0 text-text-muted transition-colors group-hover:text-fedex-purple"
                aria-hidden="true"
              />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
