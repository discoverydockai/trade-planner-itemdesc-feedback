"use client";

import { useEffect, useRef } from "react";
import { Monitor, Smartphone } from "lucide-react";

interface CameraMenuProps {
  onUploadFromComputer: () => void;
  onTakePhotoOnPhone: () => void;
  onClose: () => void;
}

export function CameraMenu({
  onUploadFromComputer,
  onTakePhotoOnPhone,
  onClose,
}: CameraMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);

  // Close on click outside
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    // Use a micro-delay so the triggering click doesn't immediately close the menu
    const t = setTimeout(() => document.addEventListener("mousedown", handler), 0);
    return () => {
      clearTimeout(t);
      document.removeEventListener("mousedown", handler);
    };
  }, [onClose]);

  // Close on Escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      ref={menuRef}
      role="menu"
      className="absolute right-0 top-full mt-2 z-40 min-w-[240px] rounded-lg border border-surface-border bg-white shadow-lg overflow-hidden text-left"
    >
      <button
        role="menuitem"
        onClick={onUploadFromComputer}
        className="w-full flex items-center gap-3 px-4 py-3 text-sm text-text-primary hover:bg-gray-1 transition-colors"
      >
        <Monitor className="h-4 w-4 text-text-secondary" />
        <span>Upload from computer</span>
      </button>
      <div className="border-t border-surface-border" />
      <button
        role="menuitem"
        onClick={onTakePhotoOnPhone}
        className="w-full flex items-center gap-3 px-4 py-3 text-sm text-text-primary hover:bg-gray-1 transition-colors"
      >
        <Smartphone className="h-4 w-4 text-text-secondary" />
        <span>Take photo on phone</span>
      </button>
    </div>
  );
}
