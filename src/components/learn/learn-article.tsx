"use client";

import * as React from "react";
import { learnArticles } from "@/content/learn/registry";
import { ArticleMeta } from "./article-meta";
import { ArticleToc } from "./article-toc";
import { RelatedTopics } from "./related-topics";
import { ArticleFeedback } from "./article-feedback";

interface LearnArticleProps {
  slug: string;
  /** Drawer-owned ref for scroll-into-view positioning. */
  articleRef: React.RefObject<HTMLDivElement>;
}

/**
 * Full Learn drawer entry: metadata strip, auto TOC, the MDX body, related
 * topics, and a feedback footer. Open/close behavior stays in the drawer.
 */
export function LearnArticle({ slug, articleRef }: LearnArticleProps) {
  const bodyRef = React.useRef<HTMLDivElement>(null);
  const article = learnArticles[slug];

  if (!article) return null;

  const { Component, frontmatter } = article;

  return (
    <div
      ref={articleRef}
      id={`learn-article-${slug}`}
      className="scroll-mt-4 animate-fade-in-up"
    >
      <div className="space-y-3">
        <ArticleMeta frontmatter={frontmatter} articleRef={bodyRef} slug={slug} />
        <ArticleToc articleRef={bodyRef} slug={slug} />
      </div>
      <div ref={bodyRef} className="mt-3">
        <Component />
      </div>
      <RelatedTopics slugs={frontmatter.relatedTopics} />
      <ArticleFeedback key={slug} />
    </div>
  );
}
