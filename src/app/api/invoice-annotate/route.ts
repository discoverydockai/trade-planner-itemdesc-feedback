import { NextRequest, NextResponse } from "next/server";
import { anthropic, MODEL } from "@/lib/anthropic";
import { INVOICE_ANNOTATE_SYSTEM } from "@/lib/prompts";
import type { InvoiceAssessment } from "@/lib/types";
import type { InvoiceAnnotateSuccess } from "@/lib/invoice-annotation-types";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_BYTES = 4 * 1024 * 1024; // matches the 4MB cap used elsewhere
const ALLOWED_TYPES = new Set(["image/png", "image/jpeg"]);

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("image");
    const assessmentRaw = formData.get("assessment");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Missing image." },
        { status: 400 }
      );
    }
    if (!ALLOWED_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: "Unsupported image type. Send a PNG or JPG." },
        { status: 400 }
      );
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "Image is over 4MB." },
        { status: 400 }
      );
    }
    if (typeof assessmentRaw !== "string") {
      return NextResponse.json(
        { error: "Missing assessment." },
        { status: 400 }
      );
    }

    let assessment: InvoiceAssessment;
    try {
      assessment = JSON.parse(assessmentRaw) as InvoiceAssessment;
    } catch {
      return NextResponse.json(
        { error: "Invalid assessment JSON." },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const data = Buffer.from(bytes).toString("base64");
    const mediaType = file.type as "image/png" | "image/jpeg";

    const response = await anthropic.messages.create({
      model: MODEL,
      thinking: { type: "disabled" },
      max_tokens: 2048,
      system: INVOICE_ANNOTATE_SYSTEM,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "image",
              source: { type: "base64", media_type: mediaType, data },
            },
            {
              type: "text",
              text: `Here is the assessment JSON. Return annotations for the fields whose status is "weak" or "missing".\n\n${JSON.stringify(
                assessment
              )}`,
            },
          ],
        },
      ],
    });

    const text =
      response.content[0]?.type === "text" ? response.content[0].text : "";
    if (!text) {
      return NextResponse.json(
        { error: "No response from analyzer." },
        { status: 502 }
      );
    }

    let parsed: InvoiceAnnotateSuccess;
    try {
      parsed = JSON.parse(text) as InvoiceAnnotateSuccess;
    } catch {
      const start = text.indexOf("{");
      const end = text.lastIndexOf("}");
      if (start === -1 || end === -1) {
        return NextResponse.json(
          { error: "Could not parse analyzer response." },
          { status: 502 }
        );
      }
      parsed = JSON.parse(text.slice(start, end + 1)) as InvoiceAnnotateSuccess;
    }

    return NextResponse.json(parsed);
  } catch (error) {
    console.error("Invoice annotate error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to annotate invoice";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
