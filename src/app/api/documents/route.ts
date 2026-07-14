import { NextRequest, NextResponse } from "next/server";
import { anthropic, MODEL } from "@/lib/anthropic";
import { DOCUMENTS_SYSTEM } from "@/lib/prompts";
import type { DocumentsRequest } from "@/lib/types";

export async function POST(req: NextRequest) {
  try {
    const body: DocumentsRequest = await req.json();

    const userMessage = `Origin: ${body.origin}
Destination: ${body.destination}
HS Code: ${body.hsCode}
Product: ${body.description}`;

    const response = await anthropic.messages.create({
      model: MODEL,
      thinking: { type: "disabled" },
      max_tokens: 1024,
      system: DOCUMENTS_SYSTEM,
      messages: [{ role: "user", content: userMessage }],
    });

    const text =
      response.content[0].type === "text" ? response.content[0].text : "";
    const data = JSON.parse(text);

    return NextResponse.json(data);
  } catch (error) {
    console.error("Documents error:", error);
    return NextResponse.json(
      { error: "Failed to get document recommendations" },
      { status: 500 }
    );
  }
}
