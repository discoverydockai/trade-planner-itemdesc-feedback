import { NextRequest, NextResponse } from "next/server";
import { anthropic, MODEL } from "@/lib/anthropic";
import { INVOICE_CHECK_SYSTEM } from "@/lib/prompts";
import type { InvoiceCheckResponse } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_BYTES = 4 * 1024 * 1024; // 4MB — Vercel hobby body limit
const ALLOWED_TYPES = new Set(["application/pdf", "image/png", "image/jpeg"]);

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("invoice");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No invoice file provided." }, { status: 400 });
    }
    if (!ALLOWED_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: "Unsupported file type. Upload a PDF, PNG, or JPG." },
        { status: 400 }
      );
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "File is over 4MB. Try a smaller file." },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const data = Buffer.from(bytes).toString("base64");

    const contentBlock =
      file.type === "application/pdf"
        ? ({
            type: "document",
            source: { type: "base64", media_type: "application/pdf", data },
          } as const)
        : ({
            type: "image",
            source: {
              type: "base64",
              media_type: file.type as "image/png" | "image/jpeg",
              data,
            },
          } as const);

    const response = await anthropic.messages.create({
      model: MODEL,
      thinking: { type: "disabled" },
      max_tokens: 4096,
      system: INVOICE_CHECK_SYSTEM,
      messages: [
        {
          role: "user",
          content: [
            contentBlock,
            {
              type: "text",
              text: "Review this commercial invoice. Extract every line item and assess each required field. Return STRICT JSON only.",
            },
          ],
        },
      ],
    });

    const text =
      response.content[0]?.type === "text" ? response.content[0].text : "";
    if (!text) {
      return NextResponse.json(
        { error: "No response from analyzer. Try again." },
        { status: 502 }
      );
    }

    let parsed: InvoiceCheckResponse;
    try {
      parsed = JSON.parse(text) as InvoiceCheckResponse;
    } catch {
      // Last-ditch: strip anything before the first { or after the last }
      const start = text.indexOf("{");
      const end = text.lastIndexOf("}");
      if (start === -1 || end === -1) {
        return NextResponse.json(
          { error: "Could not parse analyzer response." },
          { status: 502 }
        );
      }
      parsed = JSON.parse(text.slice(start, end + 1)) as InvoiceCheckResponse;
    }

    return NextResponse.json(parsed);
  } catch (error) {
    console.error("Invoice check error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to analyze invoice";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
