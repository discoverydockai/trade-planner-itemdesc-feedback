import { anthropic, MODEL } from "@/lib/anthropic";
import { CLASSIFY_SYSTEM, VISION_SYSTEM } from "@/lib/prompts";
import type { ClassifyResponse, VisionResponse } from "@/lib/types";
import type { ClassifyProvider } from "./types";

// Extracted from the original inline route handlers so the route files can
// dispatch by provider.

export const claudeProvider: ClassifyProvider = {
  async classifyText({ description, countryOfOrigin }) {
    const userMessage = countryOfOrigin
      ? `Product: ${description}\nCountry of origin: ${countryOfOrigin}`
      : `Product: ${description}`;

    const response = await anthropic.messages.create({
      model: MODEL,
      thinking: { type: "disabled" },
      max_tokens: 1024,
      system: CLASSIFY_SYSTEM,
      messages: [{ role: "user", content: userMessage }],
    });

    const text =
      response.content[0].type === "text" ? response.content[0].text : "";
    return JSON.parse(text) as ClassifyResponse;
  },

  async classifyImage({ file }) {
    // baseUrl is ignored here — only Zonos needs the public origin.
    const bytes = await file.arrayBuffer();
    const base64 = Buffer.from(bytes).toString("base64");
    const mimeType = (file.type || "image/jpeg") as
      | "image/jpeg"
      | "image/png"
      | "image/gif"
      | "image/webp";

    const response = await anthropic.messages.create({
      model: MODEL,
      thinking: { type: "disabled" },
      max_tokens: 1024,
      system: VISION_SYSTEM,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "image",
              source: {
                type: "base64",
                media_type: mimeType,
                data: base64,
              },
            },
            {
              type: "text",
              text: "Identify this product and extract attributes for customs classification.",
            },
          ],
        },
      ],
    });

    const text =
      response.content[0].type === "text" ? response.content[0].text : "";
    return JSON.parse(text) as VisionResponse;
  },
};
