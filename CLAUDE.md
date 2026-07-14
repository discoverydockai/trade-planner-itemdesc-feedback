# Clearance Playground Demo

## Project context

This is an internal demo of FedEx's "Clearance Playground" concept: a public-facing tool on FedEx.com that helps shippers understand international shipping requirements before they ship. The demo is built for a design workshop, not production. It should look and feel close to the high-fidelity design but does not need to match pixel-for-pixel.

## Tech stack

- **Framework:** Next.js 14 (App Router)
- **UI components:** shadcn/ui
- **Styling:** Tailwind CSS with custom theme tokens (see STYLE_GUIDE.md)
- **AI backend:** Anthropic Claude API (claude-haiku-4-5) for all intelligence features
- **Language:** TypeScript

## Project structure

```
src/
  app/
    page.tsx              # Main playground page
    layout.tsx            # Root layout with FedEx header
    api/
      classify/route.ts   # HS classification endpoint
      describe/route.ts   # Description strength feedback endpoint
      duties/route.ts     # Duties & taxes estimation endpoint
      documents/route.ts  # Document recommendation endpoint
      vision/route.ts     # Image-to-commodity extraction endpoint
  components/
    layout/
      header.tsx          # FedEx navigation header
      footer.tsx          # Minimal footer
    playground/
      search-hero.tsx     # Hero section with search bar and quick-pick chips
      input-panel.tsx     # Left panel: product input, HS result, origin/dest, value
      results-panel.tsx   # Right panel: duties, cost breakdown, documents
      description-strength.tsx  # Description quality feedback module
      hs-classification.tsx     # HS code suggestion with confidence
      duty-estimate.tsx         # Duty rate and cost breakdown cards
      document-list.tsx         # Required documents section
      image-upload.tsx          # Photo upload for Vision capability
      quick-chips.tsx           # Example product chips (Umbrellas, Surfboard, etc.)
  lib/
    anthropic.ts          # Claude API client helper
    types.ts              # Shared TypeScript types
    countries.ts          # Country list for dropdowns
    prompts.ts            # All Claude prompt templates (centralized)
  data/
    examples.ts           # Quick-pick chip definitions
```

## Coding conventions

- Use shadcn/ui components wherever possible (Button, Input, Select, Card, Badge, Skeleton, Separator)
- All styling via Tailwind utility classes using the custom theme tokens from STYLE_GUIDE.md
- No inline styles
- All Claude API calls go through Next.js API routes (never call from the client directly)
- Keep prompt templates in `lib/prompts.ts` so they're easy to iterate on
- Use TypeScript interfaces for all API request/response shapes in `lib/types.ts`
- Use loading skeletons per module (not a single page-level spinner)
- Each result module loads independently and handles its own error state

## AI integration approach

All intelligence features are powered by Claude API calls from Next.js API routes. Each capability maps to one API route:

1. **HS Classification** (`/api/classify`): Given a product description + optional country of origin, return suggested HS codes with confidence scores and plain-language explanations.
2. **Description Strength** (`/api/describe`): Given an item description, rate its clearance-readiness (Weak/OK/Strong) and suggest improvements.
3. **Duties & Taxes** (`/api/duties`): Given HS code + origin + destination + value, estimate duty rates and total landed cost.
4. **Document Recommendations** (`/api/documents`): Given origin + destination + HS code, list required documents with explanations.
5. **Vision / Image Upload** (`/api/vision`): Given a product image, extract suggested product description and attributes.

## Environment variables

```
ANTHROPIC_API_KEY=sk-ant-...
```

## Important notes

- This is a demo, not production software. Prioritize visual fidelity and realistic AI responses over robustness.
- Do NOT mock API responses. All intelligence should come from real Claude API calls.
- Show realistic loading states (1-3 seconds per module) since these are real API calls.
- The FedEx header is decorative only; nav links don't need to work.
- The "Create shipment" CTA is a button that doesn't navigate anywhere; it's a discussion prop.
