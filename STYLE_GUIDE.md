# Clearance Playground — Style Guide

This document defines the visual design tokens and component styling for the Clearance Playground demo. Use these as the source of truth when building components. The goal is a look and feel close to authentic FedEx.com.

Reference: see `design-reference/desktop.png` and `design-reference/mobile.png`.

## Color tokens

Defined in `tailwind.config.ts` under `theme.extend.colors`:

```ts
colors: {
  fedex: {
    purple: '#4D148C',         // Primary brand, header bar, links, HS code text
    'purple-dark': '#3D1070',  // Darker purple (hover on purple surfaces)
    'purple-light': '#F3EDF9', // Light purple tint
    orange: '#FF6200',         // Primary CTA, SEARCH button, required-field asterisks
    'orange-hover': '#E55800', // Orange hover state
    blue: '#1B7FC4',           // "FEDEX GLOBAL READY" badge
    teal: '#7DD3D8',           // HS-code description box border
    'teal-light': '#F0FAFB',   // HS-code description box fill
  },
  surface: {
    primary: '#FFFFFF',
    secondary: '#F9FAFB',
    border: '#D5DAE2',
    'border-focus': '#4D148C',
  },
  gray: { 1: '#F9FAFB', 2: '#F0F2F5', 3: '#D5DAE2' },
  text: {
    primary: '#1A1A1A',
    secondary: '#6B6B6B',
    muted: '#999999',
    inverse: '#FFFFFF',
    link: '#4D148C',
  },
  confidence: { strong: '#008A00', ok: '#F7B118', weak: '#DE002E' },
}
```

## Typography

**FedEx Sans** is the brand typeface, self-hosted from `src/fonts/` and loaded
via `next/font/local` in `src/app/layout.tsx` (weights: Light 300, Regular 400,
Medium 500, Bold 700). Tailwind's `font-sans` token points at the
`--font-fedex-sans` CSS variable, with a `system-ui` stack as fallback. Note
FedEx Sans is proprietary — fine for an internal demo, but it should not ship
on a public site without a license.

| Element                  | Class                                                                |
|--------------------------|----------------------------------------------------------------------|
| Hero heading             | `text-4xl md:text-5xl font-light text-text-primary`                  |
| Hero subtitle            | `text-base text-text-secondary`                                      |
| Section heading          | `text-lg font-semibold text-text-primary`                            |
| Module label             | `text-xs font-semibold uppercase tracking-wider text-text-secondary` |
| Big number (duty %)      | `text-5xl font-light text-text-primary`                              |
| Field label              | `text-sm font-medium text-text-primary`                              |
| Body / values            | `text-sm text-text-primary`                                          |
| Badge text               | `text-[11px] font-bold uppercase tracking-wider`                     |

## Layout

```
[Header]            — full-width solid purple bar (#4D148C), no border
[Hero]              — white bg, decorative cobe globe, centered content (max-w-2xl)
  [Badge: blue "FEDEX GLOBAL READY"]
  [Heading: "Know before you ship"]
  [Subtitle]
  [Mode tabs: Product / URL / HS code]
  [Search input + separate orange SEARCH button]
  [Quick-pick chips, prefixed with "Try"]
[Main content]      — max-w-5xl, two panels (Refine your estimate | Costs)
[Live shipments]    — centered ticker section
[Footer]            — white link columns + bottom purple strip
```

- Hero content: `max-w-2xl mx-auto text-center`
- Main two-panel area: `max-w-5xl mx-auto`, stacks on mobile (`flex-col lg:flex-row`)
- Card padding `p-6`; gaps `gap-4`/`gap-6`; panel gap `gap-8`

## Corners & field height

- **Straight edges everywhere.** `tailwind.config.ts` overrides `borderRadius`
  so every `rounded-*` utility resolves to `0` — cards, buttons, inputs,
  selects, panel sub-cards, badges, and dialogs all have square corners.
- **Pill exceptions:** `rounded-full` is left untouched. Only the input-mode
  selector tabs (Product / URL / HS code) and the quick-pick chips use it.
- **Input field height is 56px** (`h-14`) — applies to text inputs, selects,
  and the hero search bar + SEARCH button.

## Component styling

### Header

- Solid `bg-fedex-purple` bar, height `h-16`, no bottom border
- White FedEx wordmark (white "Fed", orange "Ex")
- Nav (`Shipping, Tracking, Design & Print, Locations, Support`) in `text-white/90`, each with a down-chevron
- Right side: "Sign up or Log In", account icon, search icon — all white
- Dev controls (provider toggle, tweaks toggle) styled translucent-white to sit on the purple bar
- Mobile: logo + hamburger only

### Hero search

- Mode tabs render as a pill-button row above the search bar; "Product" selected by default
- Search bar: white input box, `rounded-lg`, thin border, camera icon inside on the right
- SEARCH button: separate `bg-fedex-orange` button, `rounded-lg`, bold uppercase text
- Badge: `variant="blue"` — solid `bg-fedex-blue`, white uppercase text

### Quick-pick chips

- Row prefixed with the word "Try"
- Clean white pills, thin border, text only (no emoji): Umbrella, Surfboard, Wine
- `rounded-full border border-surface-border bg-white px-4 py-1.5 hover:border-fedex-purple hover:text-fedex-purple`

### Input panel — "Refine your estimate"

- Card: `bg-gray-1`, no visible border (`border-transparent`), subtle shadow
- Field labels in `text-sm font-medium text-text-primary`; required fields get an orange `*`
- "Item description *" text input
- "HS code *" — its own input (read-only, auto-classified), with the HS description in a
  teal-bordered box below it (`border-fedex-teal bg-fedex-teal-light`)
- "From *" / "To *" — two side-by-side selects
- "Value (USD) *" and "Country of Origin" — labels carry a purple ✨ "AI estimated" badge when auto-filled
- Description strength meter: 3 segments coloured with `confidence.weak/ok/strong`

### Results panel — "Costs"

- Card: `bg-gray-1`, no visible border, subtle shadow
- "DUTY RATE" card: label + big percentage only (no total-duties line)
- "COSTS BREAKDOWN" card: line items with right-aligned amounts, separator, then bold "Totals"
- "Recommended documents": each card has a file icon, document name (orange `*` if required),
  and underlined "View requirements" / "View form" links
- Two stacked full-width CTAs:
  - Primary: `variant="orange"` — "CREATE SHIPMENT"
  - Secondary: `variant="orange-outline"` — "RATES & DELIVERY TIMES"

### Live shipments ticker

- Centered heading "Live shipments" + subtitle
- Vertical marquee of route rows with a top/bottom fade-out gradient mask

### Footer

- White section: OUR COMPANY / MORE FROM FEDEX / LANGUAGE columns, then a "FOLLOW FEDEX" social row
- Bottom thin purple strip: "© FedEx 1995–2024" left, legal links right (white text)

### Buttons (`variant`)

- `default` — purple fill
- `orange` — orange fill (primary CTA)
- `orange-outline` — orange border + orange text, fills orange on hover (secondary CTA)
- `outline`, `ghost`, `link`

### Loading states

- Per-module shadcn `Skeleton` components (HS code, duty rate, cost breakdown, documents)

## Responsive behavior

- Two-panel layout stacks on mobile (Costs below Refine your estimate)
- Header collapses to logo + hamburger
- Verify at 375px against `design-reference/mobile.png`

## Animations

- Module results: `animate-fade-in-up` on completion
- Skeleton pulse for loading
- Subtle colour transitions on hover; no heavy scroll animations
