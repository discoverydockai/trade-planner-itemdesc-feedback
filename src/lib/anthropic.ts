import Anthropic from "@anthropic-ai/sdk";

export const anthropic = new Anthropic();

// Claude Haiku 4.5 — the cheapest currently-supported (non-retired) Claude model,
// and a good fit for these single-call JSON extraction/classification tasks (no
// deep reasoning needed). It replaces the retired claude-sonnet-4-20250514.
// Callers pass `thinking: { type: "disabled" }` so the response is a single text
// block of JSON (matching the `content[0]` parse) with no thinking tokens or cost.
export const MODEL = "claude-haiku-4-5";
