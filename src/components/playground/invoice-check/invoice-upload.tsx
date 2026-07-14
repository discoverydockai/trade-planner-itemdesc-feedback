"use client";

import { useRef, useState, useCallback } from "react";
import { Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ALLOWED_EXTENSIONS, validateInvoiceFile } from "@/lib/invoice-upload-rules";

interface InvoiceUploadProps {
  /** Called with the validated file as soon as it is picked. */
  onSelect: (f: File) => void;
}

export function InvoiceUpload({ onSelect }: InvoiceUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleFile = useCallback(
    (f: File) => {
      const err = validateInvoiceFile(f);
      if (err) {
        setLocalError(err);
        return;
      }
      setLocalError(null);
      onSelect(f);
    },
    [onSelect]
  );

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) handleFile(f);
    e.target.value = "";
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files?.[0];
    if (f) handleFile(f);
  };

  return (
    <div>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        className={`border-2 border-dashed bg-white p-10 text-center transition-colors ${
          dragOver ? "border-fedex-purple bg-fedex-purple/5" : "border-surface-border"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept={ALLOWED_EXTENSIONS.join(",")}
          className="sr-only"
          onChange={handleInputChange}
          aria-describedby="upload-help"
        />
        <Upload className="mx-auto h-10 w-10 text-text-secondary" aria-hidden="true" />
        <p className="mt-3 text-base font-medium text-text-primary">
          Drop your commercial invoice here
        </p>
        <p id="upload-help" className="mt-1 text-sm text-text-secondary">
          PDF, PNG, or JPG &middot; up to 4MB
        </p>
        <Button onClick={() => inputRef.current?.click()} className="mt-5">
          Choose a file
        </Button>
        {localError && (
          <p className="mt-4 text-sm text-confidence-weak" role="alert">
            {localError}
          </p>
        )}
      </div>
    </div>
  );
}
