"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import { VideoEmbed } from "@/components/learn/video-embed";

interface VideoModalProps {
  open: boolean;
  onClose: () => void;
}

/** Centered modal that plays the international-shipping intro video. */
export function VideoModal({ open, onClose }: VideoModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 animate-fade-in-up motion-reduce:animate-none"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="video-modal-title"
    >
      <div
        className="relative w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full text-text-secondary transition-colors hover:bg-gray-2 hover:text-text-primary"
        >
          <X className="h-4 w-4" />
        </button>

        <h2
          id="video-modal-title"
          className="mb-2 pr-8 text-lg font-semibold text-text-primary"
        >
          A 60-second intro to international shipping
        </h2>

        <VideoEmbed
          src="/videos/How%20to%20Ship%20Internationally%20FedEx.mp4"
          title="A 60-second intro to international shipping"
        />
      </div>
    </div>
  );
}
