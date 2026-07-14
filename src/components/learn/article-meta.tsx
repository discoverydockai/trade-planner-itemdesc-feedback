"use client";

import * as React from "react";
import type { LearnFrontmatter } from "@/content/learn/registry";

function formatDate(iso: string): string | null {
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

interface ArticleMetaProps {
  frontmatter: LearnFrontmatter;
  /** Ref to the rendered article, used to compute read time. */
  articleRef: React.RefObject<HTMLElement>;
  /** Changes when the active article changes, so read time recomputes. */
  slug: string;
}

/** One-line metadata strip: read time · last updated · draft badge. */
export function ArticleMeta({ frontmatter, articleRef, slug }: ArticleMetaProps) {
  const [readMinutes, setReadMinutes] = React.useState<number | null>(null);

  React.useEffect(() => {
    const text = articleRef.current?.textContent ?? "";
    const words = text.trim().split(/\s+/).filter(Boolean).length;
    setReadMinutes(words > 0 ? Math.max(1, Math.ceil(words / 200)) : null);
  }, [articleRef, slug]);

  const updated = frontmatter.lastUpdated
    ? formatDate(frontmatter.lastUpdated)
    : null;

  const items: React.ReactNode[] = [];
  if (readMinutes) items.push(`${readMinutes} min read`);
  if (updated) items.push(`Updated ${updated}`);

  if (items.length === 0 && frontmatter.reviewStatus !== "draft") return null;

  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-text-muted">
      {items.map((item, i) => (
        <React.Fragment key={i}>
          {i > 0 && <span aria-hidden="true">·</span>}
          <span>{item}</span>
        </React.Fragment>
      ))}
      {frontmatter.reviewStatus === "draft" && (
        <>
          {items.length > 0 && <span aria-hidden="true">·</span>}
          <span className="rounded bg-surface-secondary px-1.5 py-0.5 font-medium text-text-secondary">
            Draft
          </span>
        </>
      )}
    </div>
  );
}
