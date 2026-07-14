// Shared validation rules for invoice file uploads. Both the dedicated
// invoice-check mode and the search-hero "Invoice" tab use these so they
// cannot drift apart.

export const ALLOWED_MIME = [
  "application/pdf",
  "image/png",
  "image/jpeg",
] as const;

export const ALLOWED_EXTENSIONS = [".pdf", ".png", ".jpg", ".jpeg"] as const;

// 4MB matches Vercel hobby's serverless request body cap.
export const MAX_BYTES = 4 * 1024 * 1024;

export function validateInvoiceFile(f: File): string | null {
  if (!(ALLOWED_MIME as readonly string[]).includes(f.type)) {
    return "Unsupported file type. Upload a PDF, PNG, or JPG.";
  }
  if (f.size > MAX_BYTES) {
    return "File is over 4MB. Try a smaller file.";
  }
  return null;
}
