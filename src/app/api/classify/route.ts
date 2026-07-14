import { NextRequest, NextResponse } from "next/server";
import { claudeProvider } from "@/lib/providers/claude";
import { zonosProvider } from "@/lib/providers/zonos";
import type { Provider } from "@/lib/providers/types";
import type { ClassifyRequest } from "@/lib/types";

function getProvider(req: NextRequest): Provider {
  const p = req.nextUrl.searchParams.get("provider");
  return p === "zonos" ? "zonos" : "claude";
}

export async function POST(req: NextRequest) {
  const provider = getProvider(req);
  const impl = provider === "zonos" ? zonosProvider : claudeProvider;

  try {
    const body: ClassifyRequest = await req.json();
    const data = await impl.classifyText({
      description: body.description,
      countryOfOrigin: body.countryOfOrigin,
    });
    return NextResponse.json(data);
  } catch (error) {
    console.error(`Classify error [${provider}]:`, error);
    const message =
      error instanceof Error ? error.message : "Failed to classify product";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
