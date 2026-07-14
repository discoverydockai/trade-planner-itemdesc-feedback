import { NextRequest, NextResponse } from "next/server";
import { anthropic, MODEL } from "@/lib/anthropic";
import { DUTIES_SYSTEM } from "@/lib/prompts";
import { zonosLandedCost } from "@/lib/providers/zonos";
import type { Provider } from "@/lib/providers/types";
import type { DutiesRequest } from "@/lib/types";

function getProvider(req: NextRequest): Provider {
  const p = req.nextUrl.searchParams.get("provider");
  return p === "zonos" ? "zonos" : "claude";
}

export async function POST(req: NextRequest) {
  try {
    const body: DutiesRequest = await req.json();
    const provider = getProvider(req);

    if (provider === "zonos") {
      const data = await zonosLandedCost(body);
      return NextResponse.json(data);
    }

    // Claude path (default)
    const userMessage = `Product: ${body.description}
HS Code: ${body.hsCode}
Origin: ${body.origin}
Destination: ${body.destination}
Declared value: ${body.value} ${body.currency}
${body.countryOfOrigin ? `Country of origin: ${body.countryOfOrigin}` : ""}`;

    const response = await anthropic.messages.create({
      model: MODEL,
      thinking: { type: "disabled" },
      max_tokens: 1024,
      system: DUTIES_SYSTEM,
      messages: [{ role: "user", content: userMessage }],
    });

    const text =
      response.content[0].type === "text" ? response.content[0].text : "";
    const data = JSON.parse(text);

    return NextResponse.json(data);
  } catch (error) {
    console.error("Duties error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to estimate duties";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
