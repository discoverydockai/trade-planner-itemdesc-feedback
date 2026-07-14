"use client";

import * as React from "react";

interface Heading {
  id: string;
  text: string;
}

interface ArticleTocProps {
  /** Ref to the rendered article whose H2s become the TOC. */
  articleRef: React.RefObject<HTMLElement>;
  /** Changes when the active article changes, so headings re-scan. */
  slug: string;
}

/** Auto table of contents built from the article's H2 headings. */
export function ArticleToc({ articleRef, slug }: ArticleTocProps) {
  const [headings, setHeadings] = React.useState<Heading[]>([]);

  React.useEffect(() => {
    const root = articleRef.current;
    if (!root) return;
    const found: Heading[] = [];
    root.querySelectorAll("h2").forEach((h) => {
      if (h.id) found.push({ id: h.id, text: h.textContent ?? "" });
    });
    setHeadings(found);
  }, [articleRef, slug]);

  if (headings.length < 2) return null;

  function scrollTo(id: string) {
    const target = articleRef.current?.querySelector(`#${CSS.escape(id)}`);
    if (!target) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ block: "start", behavior: reduced ? "auto" : "smooth" });
  }

  return (
    <nav
      aria-label="On this page"
      className="rounded-lg border border-surface-border bg-surface-secondary p-3"
    >
      <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-text-muted">
        On this page
      </p>
      <ul className="space-y-1">
        {headings.map((h) => (
          <li key={h.id}>
            <button
              type="button"
              onClick={() => scrollTo(h.id)}
              className="text-left text-xs text-text-link hover:underline"
            >
              {h.text}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
