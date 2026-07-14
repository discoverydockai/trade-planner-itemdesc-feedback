import { NextRequest, NextResponse } from "next/server";
import { anthropic, MODEL } from "@/lib/anthropic";
import { DESCRIBE_SYSTEM } from "@/lib/prompts";
import { zonosValidateDescription } from "@/lib/providers/zonos";
import type { Provider } from "@/lib/providers/types";
import type { DescribeRequest, DescribeResponse } from "@/lib/types";

function getProvider(req: NextRequest): Provider {
  const p = req.nextUrl.searchParams.get("provider");
  return p === "zonos" ? "zonos" : "claude";
}

// Local-dev fallback. Without the provider's API key the real call can't run,
// so we return a deterministic, description-aware sample purely so the
// description-strength UI (and its hint styles) is viewable locally.
// Production has both keys and always uses the real engines.
function sampleDescribe(description: string): DescribeResponse {
  const text = (description || "").trim();
  const words = text ? text.split(/\s+/).length : 0;
  const hasNumber = /\d/.test(text);
  const hasUnit =
    /\b(ml|l|kg|g|cm|mm|oz|lb|inch|"|%|pcs|pack|count|litre|liter|watt|w|v)\b/i.test(text);
  const hasMaterial =
    /\b(cotton|leather|wood|steel|alumin\w*|glass|plastic|silk|wool|ceramic|stainless|polyester|silicon\w*|nylon|linen)\b/i.test(text);

  let score = 0;
  if (words >= 3) score += 1;
  if (words >= 6) score += 1;
  if (hasNumber || hasUnit) score += 1;
  if (hasMaterial) score += 1;

  const strength: DescribeResponse["strength"] =
    score >= 3 ? "strong" : score >= 1 ? "ok" : "weak";

  // Mirror Zonos's missing-attribute phrasing so the hint UI is exercised.
  const missingAttributes: string[] = [];
  if (!hasMaterial) missingAttributes.push("material or composition");
  if (!(hasNumber || hasUnit)) missingAttributes.push("size or quantity");
  if (words < 6) missingAttributes.push("intended use");

  const improvements = missingAttributes.map((m) => `Add the ${m}.`);

  const feedback =
    strength === "strong"
      ? "This is a good item description. It clearly tells customs what your item is."
      : strength === "ok"
        ? "Good start. Adding a little more detail will help your item clear customs smoothly."
        : "We couldn't tell what this item is. Describe what it is, what it's made of, and what it's used for.";

  const suggestedDescription =
    strength === "strong"
      ? text
      : text
        ? `${text}, made of [material], [size or quantity], used for [purpose]`
        : "e.g. Red wine, Bordeaux AOC, 750 ml glass bottles, 13.5% ABV";

  return {
    strength,
    score: score * 25,
    feedback,
    suggestedDescription,
    improvements,
    // Mirror the Zonos status buckets so all three feedback-card states are
    // testable locally without a credential token.
    status:
      strength === "strong"
        ? "READY"
        : strength === "ok"
          ? "INCOMPLETE"
          : "UNRECOGNIZABLE",
    missingAttributes: strength === "strong" ? [] : missingAttributes,
    source: "sample",
  };
}

export async function POST(req: NextRequest) {
  const provider = getProvider(req);

  try {
    const body: DescribeRequest = await req.json();

    // Zonos path — classification readiness (customsDescriptionValidate)
    if (provider === "zonos") {
      if (!process.env.ZONOS_CREDENTIAL_TOKEN) {
        return NextResponse.json(sampleDescribe(body.description));
      }
      const data = await zonosValidateDescription(body.description);
      return NextResponse.json(data);
    }

    // Claude path (default)
    if (!process.env.ANTHROPIC_API_KEY) {
      return NextResponse.json(sampleDescribe(body.description));
    }

    const response = await anthropic.messages.create({
      model: MODEL,
      thinking: { type: "disabled" },
      max_tokens: 1024,
      system: DESCRIBE_SYSTEM,
      messages: [{ role: "user", content: `Product description: ${body.description}` }],
    });

    const text =
      response.content[0].type === "text" ? response.content[0].text : "";
    const data = JSON.parse(text);

    return NextResponse.json({ ...data, source: "claude" });
  } catch (error) {
    console.error(`Describe error [${provider}]:`, error);
    return NextResponse.json(
      { error: "Failed to evaluate description" },
      { status: 500 }
    );
  }
}
