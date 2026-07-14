"use client";

import { useState, useCallback } from "react";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { InvoiceCheckResponse } from "@/lib/types";
import { InvoiceUpload } from "./invoice-upload";
import { InvoiceProcessing } from "./invoice-processing";
import { InvoiceResult } from "./invoice-result";

interface InvoiceCheckProps {
  onBack: () => void;
  result: InvoiceCheckResponse | null;
  onResult: (r: InvoiceCheckResponse | null) => void;
}

type Phase = "upload" | "processing" | "result" | "error";

export function InvoiceCheck({ onBack, result, onResult }: InvoiceCheckProps) {
  const [phase, setPhase] = useState<Phase>(result ? "result" : "upload");
  const [error, setError] = useState<string | null>(null);
  const [lastFile, setLastFile] = useState<File | null>(null);

  const submit = useCallback(
    async (f: File) => {
      setLastFile(f);
      setPhase("processing");
      setError(null);
      try {
        const fd = new FormData();
        fd.append("invoice", f);
        const r = await fetch("/api/invoice-check", { method: "POST", body: fd });
        if (!r.ok) {
          let msg = `Analyzer returned ${r.status}.`;
          try {
            const body = (await r.json()) as { error?: string };
            if (body?.error) msg = body.error;
          } catch {
            // ignore
          }
          setError(msg);
          setPhase("error");
          return;
        }
        const data = (await r.json()) as InvoiceCheckResponse;
        onResult(data);
        setPhase("result");
      } catch (e) {
        setError(e instanceof Error ? e.message : "Network error.");
        setPhase("error");
      }
    },
    [onResult]
  );

  const handleRetry = () => {
    if (lastFile) submit(lastFile);
  };

  const handleCheckAnother = () => {
    onResult(null);
    setLastFile(null);
    setPhase("upload");
  };

  return (
    <section
      className="max-w-3xl mx-auto px-4 sm:px-6 pt-6 lg:pt-8 pb-12 animate-fade-in-up motion-reduce:animate-none"
      aria-labelledby="invoice-check-heading"
    >
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1 text-sm font-medium text-text-link transition-colors hover:text-[#005f8f] hover:underline"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back
      </button>

      <h1
        id="invoice-check-heading"
        className="mt-6 text-3xl font-light leading-tight text-text-primary md:text-4xl"
      >
        Invoice health check
      </h1>
      <p className="mt-2 text-base text-text-secondary md:text-lg">
        Upload a commercial invoice and we&apos;ll tell you how customs-ready it is.
      </p>

      <div className="mt-8">
        {phase === "upload" && <InvoiceUpload onSelect={submit} />}

        {phase === "processing" && <InvoiceProcessing />}

        {phase === "error" && (
          <div className="border border-confidence-weak/40 bg-white p-6">
            <h2 className="text-base font-semibold text-text-primary">
              Something went wrong
            </h2>
            <p className="mt-2 text-sm text-text-secondary">{error}</p>
            <div className="mt-4 flex gap-3">
              <Button onClick={handleRetry}>Try again</Button>
              <Button variant="outline" onClick={handleCheckAnother}>
                Pick a different file
              </Button>
            </div>
          </div>
        )}

        {phase === "result" && result && (
          <InvoiceResult
            result={result}
            file={lastFile}
            onCheckAnother={handleCheckAnother}
          />
        )}
      </div>
    </section>
  );
}
