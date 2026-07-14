"use client";

import { useEffect, useRef, useState } from "react";
import QRCode from "react-qr-code";
import { X, Check } from "lucide-react";

interface QrUploadDialogProps {
  open: boolean;
  onClose: () => void;
  onPhotoReceived: (file: File) => void;
}

type Status = "creating" | "waiting" | "received" | "error";

function base64ToFile(base64: string, contentType: string): File {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const ext = contentType.split("/")[1] ?? "jpg";
  return new File([bytes], `phone-photo.${ext}`, { type: contentType });
}

export function QrUploadDialog({
  open,
  onClose,
  onPhotoReceived,
}: QrUploadDialogProps) {
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>("creating");
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Create session when dialog opens
  useEffect(() => {
    if (!open) {
      // Reset state when closed
      setSessionId(null);
      setStatus("creating");
      if (pollRef.current) {
        clearInterval(pollRef.current);
        pollRef.current = null;
      }
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/upload-session", { method: "POST" });
        if (!res.ok) throw new Error(`status ${res.status}`);
        const data = await res.json();
        if (cancelled) return;
        setSessionId(data.id);
        setStatus("waiting");
      } catch {
        if (!cancelled) setStatus("error");
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [open]);

  // Poll once we have a session ID
  useEffect(() => {
    if (!open || !sessionId || status !== "waiting") return;

    pollRef.current = setInterval(async () => {
      try {
        const res = await fetch(`/api/upload-session/${sessionId}`);
        if (!res.ok) return;
        const data = await res.json();
        if (data.image) {
          if (pollRef.current) {
            clearInterval(pollRef.current);
            pollRef.current = null;
          }
          setStatus("received");
          const file = base64ToFile(
            data.image,
            data.contentType ?? "image/jpeg"
          );
          onPhotoReceived(file);
          // Close after a short celebration
          setTimeout(() => {
            onClose();
          }, 900);
        }
      } catch {
        // Swallow transient errors; keep polling
      }
    }, 2000);

    return () => {
      if (pollRef.current) {
        clearInterval(pollRef.current);
        pollRef.current = null;
      }
    };
  }, [open, sessionId, status, onPhotoReceived, onClose]);

  // Close on Escape
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const fullUrl =
    sessionId && typeof window !== "undefined"
      ? `${window.location.origin}/upload/${sessionId}`
      : "";

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4 animate-fade-in-up"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-dialog-title"
    >
      <div
        className="bg-white rounded-2xl p-8 max-w-md w-full shadow-xl relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          aria-label="Close"
          className="absolute top-4 right-4 h-8 w-8 rounded-full text-text-secondary hover:text-text-primary hover:bg-gray-2 flex items-center justify-center transition-colors"
        >
          <X className="h-4 w-4" />
        </button>

        <h2
          id="qr-dialog-title"
          className="text-lg font-semibold text-text-primary mb-1 text-center"
        >
          Take a photo with your phone
        </h2>
        <p className="text-sm text-text-secondary text-center mb-6">
          Scan this QR code with your phone&apos;s camera.
        </p>

        <div className="flex items-center justify-center mb-4">
          <div className="rounded-xl border border-surface-border p-4 bg-white">
            {status === "creating" || !sessionId ? (
              <div className="h-[200px] w-[200px] rounded bg-gray-2 animate-pulse" />
            ) : (
              <QRCode
                value={fullUrl}
                size={200}
                style={{ height: "auto", maxWidth: "100%", width: "200px" }}
              />
            )}
          </div>
        </div>

        {sessionId && (
          <p className="text-xs text-text-muted text-center break-all mb-4">
            {fullUrl}
          </p>
        )}

        <div className="flex items-center justify-center gap-3 py-2">
          {status === "received" ? (
            <>
              <span className="h-5 w-5 rounded-full bg-confidence-strong/15 text-confidence-strong flex items-center justify-center">
                <Check className="h-3 w-3" />
              </span>
              <span className="text-sm font-medium text-confidence-strong">
                Photo received — analyzing...
              </span>
            </>
          ) : status === "error" ? (
            <span className="text-sm text-confidence-weak">
              Couldn&apos;t create a session. Please close and try again.
            </span>
          ) : (
            <>
              <span className="relative flex h-2.5 w-2.5" aria-hidden="true">
                <span className="absolute inset-0 rounded-full bg-fedex-purple opacity-75 animate-ping-slow" />
                <span className="relative h-2.5 w-2.5 rounded-full bg-fedex-purple" />
              </span>
              <span className="text-sm text-text-secondary">
                Waiting for you to open the link...
              </span>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
