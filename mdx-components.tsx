import type { MDXComponents } from "mdx/types";
import { GlossaryTerm } from "@/components/learn/glossary-term";
import { VideoEmbed } from "@/components/learn/video-embed";
import { LearnDiagram } from "@/components/learn/learn-diagram";

export function useMDXComponents(components: MDXComponents): MDXComponents {
  return {
    h2: (props) => (
      <h2
        className="mt-6 mb-2 text-base font-semibold text-text-primary first:mt-0"
        {...props}
      />
    ),
    h3: (props) => (
      <h3
        className="mt-4 mb-1.5 text-sm font-semibold text-text-primary"
        {...props}
      />
    ),
    p: (props) => (
      <p className="mb-3 text-sm leading-relaxed text-text-secondary" {...props} />
    ),
    a: (props) => (
      <a
        className="text-text-link underline underline-offset-2 hover:text-[#005f8f]"
        {...props}
      />
    ),
    ul: (props) => (
      <ul
        className="mb-3 ml-4 list-disc space-y-1 text-sm text-text-secondary"
        {...props}
      />
    ),
    ol: (props) => (
      <ol
        className="mb-3 ml-4 list-decimal space-y-1 text-sm text-text-secondary"
        {...props}
      />
    ),
    li: (props) => <li className="leading-relaxed" {...props} />,
    strong: (props) => (
      <strong className="font-semibold text-text-primary" {...props} />
    ),
    VideoEmbed,
    LearnDiagram,
    GlossaryTerm,
    ...components,
  };
}
