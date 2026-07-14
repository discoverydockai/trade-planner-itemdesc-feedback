import type { ClassifyResponse, VisionResponse } from "@/lib/types";

export type Provider = "claude" | "zonos";

export interface ClassifyProvider {
  classifyText(input: {
    description: string;
    countryOfOrigin?: string;
  }): Promise<ClassifyResponse>;
  classifyImage(input: {
    file: File;
    // Optional absolute base URL (origin) of the current request. Zonos
    // needs it to build a public imageUrl pointing back at our /api/tmp-image
    // endpoint. Claude ignores it.
    baseUrl?: string;
  }): Promise<VisionResponse>;
}
