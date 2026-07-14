import { NextRequest, NextResponse } from "next/server";
import { anthropic, MODEL } from "@/lib/anthropic";
import { SCRAPE_SYSTEM } from "@/lib/prompts";

// URL scraping endpoint.
//
// Most e-commerce sites (Amazon, Shopify, etc.) are JavaScript-rendered
// and/or block bot user-agents on direct fetch. To handle them reliably we
// proxy through Jina AI Reader (https://r.jina.ai/{url}) — a free public
// service that fetches the URL, renders JavaScript, and returns clean
// markdown. No API key required.

export async function POST(req: NextRequest) {
  try {
    const { url } = await req.json();

    if (!url || typeof url !== "string") {
      return NextResponse.json({ error: "No URL provided" }, { status: 400 });
    }

    // Fetch via Jina AI Reader. This handles JS rendering and bot-detection
    // bypass, returning the page as clean markdown.
    const readerUrl = `https://r.jina.ai/${url}`;
    const pageRes = await fetch(readerUrl, {
      headers: {
        Accept: "text/markdown",
        "X-Return-Format": "markdown",
      },
    });

    if (!pageRes.ok) {
      const body = await pageRes.text().catch(() => "");
      console.error(
        "Jina Reader failed:",
        pageRes.status,
        body.slice(0, 200),
        "url:",
        url
      );
      return NextResponse.json(
        {
          error: `Could not fetch the page (status ${pageRes.status}). The URL may be invalid or the site may be blocking access.`,
        },
        { status: 400 }
      );
    }

    const markdown = await pageRes.text();
    const trimmed = markdown.trim().slice(0, 8000);

    if (!trimmed) {
      return NextResponse.json(
        { error: "The page returned no content. Try a different URL." },
        { status: 400 }
      );
    }

    const response = await anthropic.messages.create({
      model: MODEL,
      thinking: { type: "disabled" },
      max_tokens: 1024,
      system: SCRAPE_SYSTEM,
      messages: [
        {
          role: "user",
          content: `Extract product information from this page content:\n\nURL: ${url}\n\nPage content:\n${trimmed}`,
        },
      ],
    });

    const text =
      response.content[0].type === "text" ? response.content[0].text : "";
    const data = JSON.parse(text);

    return NextResponse.json(data);
  } catch (error) {
    console.error("Scrape error:", error);
    const message =
      error instanceof Error
        ? error.message
        : "Failed to extract product information from URL";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
