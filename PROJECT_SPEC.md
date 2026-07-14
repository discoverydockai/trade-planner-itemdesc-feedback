# Clearance Playground — Project Spec

## What we're building

A working demo of FedEx's "Clearance Playground": a single-page web tool that helps shippers understand duties, taxes, HS codes, and required documents for international shipments. All intelligence is powered by real Claude API calls (not mocked data).

This demo is for an internal design workshop. It needs to look polished and feel real, but it's not production software.

## Reference files

- `STYLE_GUIDE.md` — all design tokens, colors, typography, component styling
- `CLAUDE.md` — project conventions and file structure
- `Playground.png` — high-fidelity design reference (in project root)

## Setup

1. Create a Next.js 14 app with App Router and TypeScript
2. Install and configure shadcn/ui
3. Install lucide-react for icons
4. Configure Tailwind with the custom color tokens from STYLE_GUIDE.md
5. Set up environment variable: `ANTHROPIC_API_KEY`

## Build order

Follow this sequence. Complete each step fully before moving to the next.

### Step 1: Layout and header

Build the page shell:
- Root layout with the FedEx header (decorative, links don't need to work)
- FedEx logo as styled text: "Fed" in purple, "Ex" in orange, bold
- Nav items: Ship, Tracking, Design & print, Locations, Support (static)
- Right side: search icon + "Carter" avatar placeholder
- Page background: white

### Step 2: Hero section

Below the header:
- Light gray background section
- "FEDEX CLEARANCE TOOLS" badge (small, centered, bordered pill)
- "Know before you ship" heading (large, light weight)
- Subtitle: "Search by product name or HS code to see duties, tariffs, and landed costs — before your shipment is on its way."
- Search bar: large, rounded-full, with magnifying glass icon on left and orange "Search" button on right
- Quick-pick chips below: ☂️ Umbrellas, 🏄 Surfboard, 🍷 Wine, 🍺 Beer
- Clicking a chip fills the search bar with that product name and triggers search

### Step 3: Two-panel layout (static structure)

Below the hero, create the two-panel grid:

**Left panel — "Refine your estimate"**
- Section heading: "Refine your estimate"
- Product or HS code: text input with a sparkle (✨) icon button on the right
- HS classification result area (initially hidden, shown after search)
- From: country select (default: Netherlands)
- To: country select (default: United States)
- Value (USD): number input (default: 1000)
- Country of origin: country select

**Right panel — "Results"**
- Section heading: "Results"
- Duty rate card (left sub-card): "DUTY RATE" label, large percentage, "Total duties" value
- Cost breakdown card (right sub-card): "COST BREAKDOWN" label, line items, separator, landed cost total
- "Our advisories" heading
- Required documents list (cards with document name + "View requirements" / "View form" links)
- "Create shipment" button (full width, purple)

Show skeleton loading states for the results panel initially.

### Step 4: Wire up the search flow

When the user clicks "Search" or a quick-pick chip:

1. Copy the search term into the "Product or HS code" input in the left panel
2. Show skeleton loaders in all result modules
3. Fire all API calls in parallel:
   - POST `/api/classify` — get HS code + confidence
   - POST `/api/describe` — get description strength feedback
   - POST `/api/duties` — get duty/tax estimate (waits for HS code result, or sends description)
   - POST `/api/documents` — get document recommendations (waits for HS code result)
4. As each response arrives, replace its skeleton with real content
5. Show the HS classification card in the left panel with the purple-tinted background

### Step 5: API routes

Each API route calls the Anthropic Claude API. Use `claude-sonnet-4-20250514` for all calls.

**POST `/api/classify`**

Request body:
```json
{
  "description": "Red wine (750 ml bottles)",
  "countryOfOrigin": "France"
}
```

Prompt Claude to return a JSON response with:
- `hsCode`: string (e.g. "2204.21.50")
- `hsDescription`: string (plain-language description of what this code covers)
- `confidence`: "high" | "medium" | "low"
- `confidenceExplanation`: string (why this confidence level)
- `alternativeCodes`: array of { hsCode, description, reason } (0-2 alternatives)

**POST `/api/describe`**

Request body:
```json
{
  "description": "Red wine (750 ml bottles)"
}
```

Prompt Claude to return:
- `strength`: "strong" | "ok" | "weak"
- `score`: number (1-10)
- `feedback`: string (what's good or bad about this description)
- `suggestedDescription`: string (improved version for customs)
- `improvements`: string[] (list of specific suggestions)

**POST `/api/duties`**

Request body:
```json
{
  "description": "Red wine (750 ml bottles)",
  "hsCode": "2204.21.50",
  "origin": "Netherlands",
  "destination": "United States",
  "value": 1000,
  "currency": "USD",
  "countryOfOrigin": "France"
}
```

Prompt Claude to return realistic duty/tax estimates:
- `dutyRate`: string (e.g. "15.00%")
- `totalDuties`: number
- `costBreakdown`: array of { label, amount } (e.g. base rate, processing fee, duties)
- `landedCost`: number (value + all costs)
- `disclaimer`: string
- `assumptions`: string[] (key assumptions made)

**POST `/api/documents`**

Request body:
```json
{
  "origin": "Netherlands",
  "destination": "United States",
  "hsCode": "2204.21.50",
  "description": "Red wine (750 ml bottles)"
}
```

Prompt Claude to return:
- `requiredDocuments`: array of { name, description, whyNeeded, formUrl? }
- `additionalNotes`: string (any lane-specific warnings or tips)

**POST `/api/vision`**

Request body: multipart form with image file

Prompt Claude (with the image) to return:
- `suggestedDescription`: string
- `attributes`: array of { label, value } (e.g. material, weight, category)
- `confidence`: "high" | "medium" | "low"

### Step 6: Interactive refinement

When the user edits any input field in the left panel and the field loses focus (or after a short debounce):
- Show a subtle "recalculating" indicator on affected result modules
- Re-fire the relevant API calls
- Update results as responses arrive

The sparkle button next to the product input should:
- Call `/api/describe` to get description strength and a suggested rewrite
- Show the strength badge (Strong/OK/Weak) inline below the input
- Show the suggested description with an "Apply" button that replaces the input value

### Step 7: Image upload (Vision)

Add an image upload zone:
- Can be a dropzone or button below the search bar, or an alternate tab/mode
- When image is uploaded, show a thumbnail preview
- Call `/api/vision` with the image
- Pre-fill the product description and any extractable attributes
- Show "Suggested from image" labels on pre-filled fields
- Then trigger the full search flow

### Step 8: Polish

- Ensure all loading skeletons look right per STYLE_GUIDE.md
- Add fade-in animations when results load
- Add hover states on all interactive elements
- Verify the HS classification card uses the purple-tinted background
- Verify the cost breakdown formatting (right-aligned amounts, separator before total)
- Add the "estimate" disclaimer below the duty results
- Add a subtle feedback section at the bottom: "Was this helpful?" with thumbs up/down

## Prompt engineering notes

All prompts should instruct Claude to:
- Respond ONLY with valid JSON (no markdown, no preamble)
- Use realistic, accurate data based on its training knowledge of trade regulations
- When uncertain, say so in the confidence field rather than making things up
- For duties/taxes: use real tariff schedules where known, clearly flag estimates vs. known rates

Example system prompt for the classify endpoint:

```
You are an international trade classification expert. Given a product description, determine the most likely Harmonized System (HS) code.

Respond ONLY with a JSON object (no markdown, no explanation outside the JSON):

{
  "hsCode": "XXXX.XX.XX",
  "hsDescription": "Plain-language description of what this HS heading covers",
  "confidence": "high" | "medium" | "low",
  "confidenceExplanation": "Why this confidence level — what information would increase it",
  "alternativeCodes": [
    { "hsCode": "XXXX.XX.XX", "description": "...", "reason": "This code if the item is actually..." }
  ]
}

Be specific and use real HS codes from the Harmonized Tariff Schedule. If the description is vague, assign lower confidence and explain what additional details would help.
```

## What success looks like

A working URL where the team can:
1. Type a product description and see real, AI-generated classification, duties, and document info
2. Click quick-pick examples that immediately show results
3. Upload a product photo and see the description auto-populated
4. Edit inputs and see results update in real time
5. See confidence indicators that feel trustworthy and informative

The demo should feel like a real product experience, not a prototype or wireframe.
