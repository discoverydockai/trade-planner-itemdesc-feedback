"use client";

import { useState, useRef } from "react";
import { Camera, Check, Loader2, X } from "lucide-react";

interface UploadPageProps {
  params: { id: string };
}

export default function MobileUploadPage({ params }: UploadPageProps) {
  const { id } = params;
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">(
    "idle"
  );

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setFile(f);
    setPreview(URL.createObjectURL(f));
    setStatus("idle");
  };

  const handleClear = () => {
    setFile(null);
    if (preview) URL.revokeObjectURL(preview);
    setPreview(null);
    setStatus("idle");
    if (cameraInputRef.current) cameraInputRef.current.value = "";
    if (galleryInputRef.current) galleryInputRef.current.value = "";
  };

  const handleSend = async () => {
    if (!file) return;
    setStatus("sending");
    try {
      const fd = new FormData();
      fd.append("image", file);
      const res = await fetch(`/api/upload-session/${id}`, {
        method: "POST",
        body: fd,
      });
      if (!res.ok) throw new Error(`status ${res.status}`);
      setStatus("sent");
    } catch {
      setStatus("error");
    }
  };

  return (
    <main className="min-h-screen bg-gray-1 flex flex-col">
      {/* Header with FedEx logo */}
      <header className="bg-white border-b border-surface-border">
        <div className="max-w-md mx-auto px-6 h-14 flex items-center">
          <svg
            width="82"
            height="23"
            viewBox="0 0 82 23"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-label="FedEx"
          >
            <path
              d="M37.8388 0.000226123V8.93496H37.7833C36.6495 7.63427 35.2337 7.18177 33.591 7.18177C30.2253 7.18177 27.6902 9.46664 26.8005 12.487C25.7852 9.15917 23.1679 7.11978 19.2872 7.11978C16.1352 7.11978 13.5178 8.56098 12.2348 11.0452V7.91866H5.89082V4.97744H12.9145V0H0V21.946H5.89082V12.6613H11.6181C11.4479 13.3312 11.3564 14.0563 11.3564 14.8129C11.3564 19.3668 14.8403 22.5623 19.2872 22.5623C23.012 22.5623 25.471 20.8213 26.7781 17.6484H21.7917C21.1308 18.5803 20.616 18.8591 19.2872 18.8591C17.7268 18.8591 16.381 17.4998 16.381 15.888L16.3824 15.8362H26.5089L26.5143 15.888C26.9539 19.5055 29.7756 22.6247 33.6481 22.6247C35.3184 22.6247 36.8482 21.8044 37.7833 20.4188H37.8388L37.8392 21.946H43.0481V0L37.8388 0.000226123ZM16.5423 12.7203C16.8652 11.3339 17.9423 10.4273 19.2872 10.4273C20.7674 10.4273 21.7897 11.3058 22.0584 12.7203C22.1717 12.7203 16.5423 12.7203 16.5423 12.7203ZM34.7325 18.5084C32.8454 18.5084 31.6727 16.7523 31.6727 14.9192C31.6727 12.9597 32.6929 11.0755 34.7325 11.0755C36.8477 11.0755 37.6899 12.9597 37.6899 14.9192C37.6899 16.7774 36.797 18.5084 34.7325 18.5084Z"
              fill="#4D148C"
            />
            <path
              d="M43.0481 21.9462V0.000244141H55.2829V4.97769H48.2592V7.9189H55.2829V12.6701H48.2592V16.9688H55.2829V21.9462H43.0481Z"
              fill="#FF6600"
            />
            <path
              d="M55.2829 21.9462L61.5335 14.9328L55.2829 7.9189L61.8776 7.9189L64.9735 11.3255L67.9545 7.9189H74.3195L68.0986 14.9041L74.4049 21.9462H67.7827L64.7154 18.5111L61.6764 21.9462L55.2829 21.9462Z"
              fill="#FF6600"
            />
          </svg>
        </div>
      </header>

      <div className="flex-1 flex items-center justify-center px-6 py-10">
        <div className="w-full max-w-md">
          {status === "sent" ? (
            <div className="bg-white rounded-2xl border border-surface-border p-8 text-center">
              <div className="h-14 w-14 rounded-full bg-confidence-strong/10 text-confidence-strong flex items-center justify-center mx-auto mb-4">
                <Check className="h-7 w-7" />
              </div>
              <h1 className="text-xl font-semibold text-text-primary mb-2">
                Photo sent
              </h1>
              <p className="text-sm text-text-secondary">
                You can close this page and head back to your computer.
              </p>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-surface-border p-8">
              <h1 className="text-xl font-semibold text-text-primary mb-1 text-center">
                Take a photo of your product
              </h1>
              <p className="text-sm text-text-secondary text-center mb-6">
                We&apos;ll use it to classify the product for customs clearance.
              </p>

              {/* Hidden inputs */}
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFileChange}
                className="hidden"
              />
              <input
                ref={galleryInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />

              {preview ? (
                <div className="space-y-4">
                  <div className="relative rounded-lg overflow-hidden border border-surface-border">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={preview}
                      alt="Preview"
                      className="w-full h-auto max-h-80 object-contain bg-gray-2"
                    />
                    <button
                      onClick={handleClear}
                      disabled={status === "sending"}
                      className="absolute top-2 right-2 h-8 w-8 rounded-full bg-white/90 border border-surface-border flex items-center justify-center text-text-secondary hover:text-text-primary disabled:opacity-40"
                      aria-label="Remove"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <button
                    onClick={handleSend}
                    disabled={status === "sending"}
                    className="w-full h-12 rounded-full bg-fedex-purple text-text-inverse font-semibold text-sm inline-flex items-center justify-center gap-2 hover:bg-fedex-purple/90 disabled:opacity-60"
                  >
                    {status === "sending" ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Sending...
                      </>
                    ) : (
                      "Send photo"
                    )}
                  </button>
                  {status === "error" && (
                    <p className="text-xs text-confidence-weak text-center">
                      Something went wrong. Try again.
                    </p>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  <button
                    onClick={() => cameraInputRef.current?.click()}
                    className="w-full h-14 rounded-full bg-fedex-purple text-text-inverse font-semibold text-sm inline-flex items-center justify-center gap-2 hover:bg-fedex-purple/90"
                  >
                    <Camera className="h-5 w-5" />
                    Take a photo
                  </button>
                  <button
                    onClick={() => galleryInputRef.current?.click()}
                    className="w-full text-sm text-text-link hover:underline"
                  >
                    Choose from gallery
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
