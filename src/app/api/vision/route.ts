import { NextRequest, NextResponse } from "next/server";
import { claudeProvider } from "@/lib/providers/claude";
import { zonosProvider } from "@/lib/providers/zonos";
import type { Provider } from "@/lib/providers/types";

function getProvider(req: NextRequest, formData: FormData): Provider {
  // Prefer form-data value (vision is multipart), fall back to URL search
  // param, default to Claude.
  const fromForm = formData.get("provider");
  if (fromForm === "zonos") return "zonos";
  const fromUrl = req.nextUrl.searchParams.get("provider");
  return fromUrl === "zonos" ? "zonos" : "claude";
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("image");
    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "No image provided" },
        { status: 400 }
      );
    }

    const provider = getProvider(req, formData);
    const impl = provider === "zonos" ? zonosProvider : claudeProvider;

    // Public origin of the current request, e.g.
    // "https://clearance-playground.vercel.app" in production or
    // "http://localhost:3000" in dev. Zonos uses this to build a
    // publicly-fetchable imageUrl pointing at our /api/tmp-image endpoint;
    // Claude ignores it.
    const baseUrl = new URL(req.url).origin;

    const data = await impl.classifyImage({ file, baseUrl });
    return NextResponse.json(data);
  } catch (error) {
    console.error("Vision error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to analyze image";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
