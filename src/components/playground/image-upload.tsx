"use client";

import { useState, useRef, useCallback } from "react";
import { Camera, X, Loader2 } from "lucide-react";
import type { VisionResponse } from "@/lib/types";

interface ImageUploadProps {
  onResult: (result: VisionResponse) => void;
}

export function ImageUpload({ onResult }: ImageUploadProps) {
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const processFile = useCallback(
    async (file: File) => {
      // Show preview
      const url = URL.createObjectURL(file);
      setPreview(url);
      setFileName(file.name);
      setLoading(true);

      try {
        const formData = new FormData();
        formData.append("image", file);

        const res = await fetch("/api/vision", {
          method: "POST",
          body: formData,
        });

        if (!res.ok) throw new Error("Vision API failed");

        const data: VisionResponse = await res.json();
        onResult(data);
      } catch {
        // Keep the preview but show nothing special on error
      } finally {
        setLoading(false);
      }
    },
    [onResult]
  );

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files?.[0];
      if (file && file.type.startsWith("image/")) {
        processFile(file);
      }
    },
    [processFile]
  );

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => setIsDragging(false);

  const clearImage = () => {
    setPreview(null);
    setFileName(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <div className="mt-3">
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />

      {!preview ? (
        <button
          onClick={() => inputRef.current?.click()}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          className={`w-full flex items-center justify-center gap-2 rounded-lg border-2 border-dashed px-4 py-3 text-sm transition-colors ${
            isDragging
              ? "border-fedex-purple bg-fedex-purple-light text-fedex-purple"
              : "border-surface-border text-text-secondary hover:border-fedex-purple hover:text-fedex-purple hover:bg-fedex-purple-light/50"
          }`}
        >
          <Camera className="h-4 w-4" />
          Upload a product photo to auto-fill
        </button>
      ) : (
        <div className="relative rounded-lg border border-surface-border overflow-hidden bg-surface-secondary">
          <div className="flex items-center gap-3 p-3">
            <img
              src={preview}
              alt="Product preview"
              className="h-16 w-16 rounded-md object-cover shrink-0"
            />
            <div className="flex-1 min-w-0">
              {loading ? (
                <div className="flex items-center gap-2 text-sm text-text-secondary">
                  <Loader2 className="h-4 w-4 animate-spin text-fedex-purple" />
                  Analyzing image...
                </div>
              ) : (
                <div>
                  <p className="text-xs text-fedex-purple font-medium">
                    Suggested from image
                  </p>
                  <p className="text-sm text-text-secondary truncate">
                    {fileName}
                  </p>
                </div>
              )}
            </div>
            <button
              onClick={clearImage}
              className="p-1 rounded-md hover:bg-white transition-colors text-text-muted"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
