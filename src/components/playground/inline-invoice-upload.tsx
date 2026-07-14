"use client";

import { useRef, useState, useCallback } from "react";
import { FileText, Loader2, Upload } from "lucide-react";
import {
  ALLOWED_EXTENSIONS,
  validateInvoiceFile,
} from "@/lib/invoice-upload-rules";
import type { InvoiceCheckResponse, InvoiceLineItem } from "@/lib/types";

interface InlineInvoiceUploadProps {
  onExtract: (lines: InvoiceLineItem[], lineCount: number) => void;
  onUnreadable: (message: string) => void;
  onError: (message: string) => void;
}

const MAX_COMMODITIES = 10;

/**
 * Compact drop zone for the search-hero "Invoice" tab. Auto-submits the file
 * to /api/invoice-check on selection and bubbles the first line item up to
 * the parent. Sized to match the height of the existing search input row so
 * the tab feels like a peer to Product / URL / HS code.
 */
export function InlineInvoiceUpload({
  onExtract,
  onUnreadable,
  onError,
}: InlineInvoiceUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);

  const submit = useCallback(
    async (f: File) => {
      setLocalError(null);
      setBusy(true);
      setFileName(f.name);
      try {
        const fd = new FormData();
        fd.append("invoice", f);
        const r = await fetch("/api/invoice-check", {
          method: "POST",
          body: fd,
        });
        if (!r.ok) {
          let msg = `Analyzer returned ${r.status}.`;
          try {
            const body = (await r.json()) as { error?: string };
            if (body?.error) msg = body.error;
          } catch {
            // non-JSON body
          }
          onError(msg);
          return;
        }
        const data = (await r.json()) as InvoiceCheckResponse;
        if (data.unreadable) {
          onUnreadable(
            data.message ?? "We couldn't read this as a commercial invoice."
          );
          return;
        }
        const items = (data.extracted.lineItems ?? []).filter(
          (li) => li.description && li.description.trim()
        );
        if (items.length === 0) {
          onUnreadable(
            "We couldn't find a product description on this invoice."
          );
          return;
        }
        onExtract(items.slice(0, MAX_COMMODITIES), items.length);
      } catch (e) {
        onError(e instanceof Error ? e.message : "Network error.");
      } finally {
        setBusy(false);
      }
    },
    [onExtract, onUnreadable, onError]
  );

  const handleFile = useCallback(
    (f: File) => {
      const err = validateInvoiceFile(f);
      if (err) {
        setLocalError(err);
        return;
      }
      submit(f);
    },
    [submit]
  );

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) handleFile(f);
    e.target.value = "";
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    if (busy) return;
    const f = e.dataTransfer.files?.[0];
    if (f) handleFile(f);
  };

  return (
    <div className="w-full">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!busy) setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        className={`flex h-14 w-full items-center gap-3 rounded-lg border-2 border-dashed bg-white px-4 transition-colors ${
          dragOver
            ? "border-fedex-purple bg-fedex-purple/5"
            : "border-surface-border"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept={ALLOWED_EXTENSIONS.join(",")}
          className="sr-only"
          onChange={handleInputChange}
          aria-describedby="inline-invoice-help"
          disabled={busy}
        />
        {busy ? (
          <Loader2
            className="h-5 w-5 flex-shrink-0 animate-spin text-fedex-purple motion-reduce:animate-none"
            aria-hidden="true"
          />
        ) : (
          <Upload
            className="h-5 w-5 flex-shrink-0 text-text-muted"
            aria-hidden="true"
          />
        )}

        <div className="flex-1 min-w-0 text-left">
          {busy ? (
            <p className="text-sm text-text-secondary" aria-live="polite">
              Reading <span className="text-text-primary">{fileName}</span>…
            </p>
          ) : (
            <p
              id="inline-invoice-help"
              className="truncate text-sm text-text-muted"
            >
              Drop a commercial invoice here, or{" "}
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="font-medium text-text-link underline-offset-2 hover:underline"
              >
                browse
              </button>
              {" — "}PDF, PNG, or JPG · up to 4MB
            </p>
          )}
        </div>

        <FileText
          className="h-5 w-5 flex-shrink-0 text-text-muted"
          aria-hidden="true"
        />
      </div>

      {localError && (
        <p className="mt-2 text-left text-xs text-red-600" role="alert">
          {localError}
        </p>
      )}
    </div>
  );
}
