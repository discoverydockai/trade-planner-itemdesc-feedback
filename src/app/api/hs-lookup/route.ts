import { NextRequest, NextResponse } from "next/server";
import { claudeProvider } from "@/lib/providers/claude";
import { zonosLookupHsCode } from "@/lib/providers/zonos";
import type { Provider } from "@/lib/providers/types";

// Dedicated HS code lookup endpoint.
//
// When the user switches to "HS Code" mode in the search bar and enters an
// HS code (e.g. "2204.21"), we call this endpoint instead of /api/classify.
//
// Zonos: uses the `hsCodeFragments` GraphQL query to look up the official
// HTS description for the given code (and returns sibling tariff-level
// variants as alternativeCodes).
//
// Claude: reuses `classifyText` since Claude recognizes HS code patterns
// when passed as a description and returns a sensible ClassifyResponse.

function getProvider(req: NextRequest): Provider {
  const p = req.nextUrl.searchParams.get("provider");
  return p === "zonos" ? "zonos" : "claude";
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { hsCode?: string };
    const hsCode = body.hsCode?.trim();
    if (!hsCode) {
      return NextResponse.json({ error: "No HS code provided" }, { status: 400 });
    }

    const provider = getProvider(req);

    if (provider === "zonos") {
      const data = await zonosLookupHsCode(hsCode);
      return NextResponse.json(data);
    }

    // Claude path — classifyText already handles HS code inputs well.
    const data = await claudeProvider.classifyText({ description: hsCode });
    return NextResponse.json(data);
  } catch (error) {
    console.error("HS lookup error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to look up HS code";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
