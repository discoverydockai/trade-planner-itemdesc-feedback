import { NextRequest, NextResponse } from "next/server";
import { zonosGreenlight } from "@/lib/providers/zonos";
import type { GreenlightRequest } from "@/lib/types";

// Greenlight is a Zonos-only capability. This route composes real Zonos
// GraphQL primitives (classificationsCalculate, valueEstimate,
// countryOfOriginInfer) into a five-area export-readiness assessment. No
// Claude / Anthropic dependency.
export async function POST(req: NextRequest) {
  try {
    const body: GreenlightRequest = await req.json();
    const data = await zonosGreenlight(body);
    return NextResponse.json(data);
  } catch (error) {
    console.error("Greenlight error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to run Greenlight check";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
