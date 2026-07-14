"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Loader2, X } from "lucide-react";
import type {
  InvoiceAssessment,
  InvoiceAssessmentKey,
  InvoiceCheckSuccess,
} from "@/lib/types";
import { FIELD_LABELS } from "@/lib/invoice-scoring";
import {
  DEFAULT_ZONE_FOR_FIELD,
  ZONE_LABELS,
  ZONE_RECTS,
  isUsableBounds,
  type AnnotationZone,
  type InvoiceAnnotateSuccess,
  type NormalizedBounds,
} from "@/lib/invoice-annotation-types";
import { useInvoiceRender } from "./use-invoice-render";

interface AnnotatedOverlayProps {
  open: boolean;
  onClose: () => void;
  file: File;
  assessment: InvoiceAssessment;
  issuesSummary: InvoiceCheckSuccess["issuesSummary"];
}

/** A resolved annotation ready to draw: always has a rectangle to highlight. */
interface ResolvedAnnotation {
  id: number;
  field: InvoiceAssessmentKey;
  label: string;
  status: "weak" | "missing";
  reason: string;
  suggestion?: string;
  rect: NormalizedBounds;
  /** "located" = precise box from the model; "zone" = a fixed region. */
  kind: "located" | "zone";
  zone?: AnnotationZone;
}

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

function clampRect(b: NormalizedBounds): NormalizedBounds {
  const x = clamp01(b.x);
  const y = clamp01(b.y);
  return {
    x,
    y,
    width: clamp01(b.width) * (x + b.width > 1 ? (1 - x) / b.width : 1),
    height: clamp01(b.height) * (y + b.height > 1 ? (1 - y) / b.height : 1),
  };
}

/**
 * Full-screen overlay (portaled to <body> so no ancestor transform can clip
 * it). The invoice is rendered large on the left with translucent highlight
 * regions drawn directly on it; a synced, numbered issues list sits on the
 * right. Hovering/focusing either side lights up the matching highlight.
 *
 * Design for imprecision: every issue resolves to a RECTANGLE. Missing fields
 * and low-confidence located fields highlight a fixed zone region; only
 * high-confidence located fields use the model's bounding box. The view is
 * fully useful from the assessment alone — the /api/invoice-annotate call only
 * UPGRADES weak fields from a zone region to a precise box when confident.
 */
export function AnnotatedOverlay({
  open,
  onClose,
  file,
  assessment,
  issuesSummary,
}: AnnotatedOverlayProps) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const render = useInvoiceRender(open ? file : null);

  // The annotate call is an ENHANCEMENT. We start with null and render zones;
  // when located boxes arrive we upgrade. Failure is silent (we keep zones).
  const [located, setLocated] = useState<
    Map<InvoiceAssessmentKey, NormalizedBounds>
  >(new Map());
  const [enhancing, setEnhancing] = useState(false);

  const [activeId, setActiveId] = useState<number | null>(null);

  const triggerReturnRef = useRef<HTMLElement | null>(null);

  // Remember the focused element so we can restore focus on close.
  useEffect(() => {
    if (open) {
      triggerReturnRef.current = document.activeElement as HTMLElement | null;
    } else if (triggerReturnRef.current) {
      triggerReturnRef.current.focus?.();
      triggerReturnRef.current = null;
    }
  }, [open]);

  // Close on Escape.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  // Lock body scroll while open.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  // Fire the enhancement request once the image is rendered.
  useEffect(() => {
    if (!open || !render.data) return;
    let cancelled = false;
    setLocated(new Map());
    setEnhancing(true);

    (async () => {
      try {
        const fd = new FormData();
        const ext = render.data!.mime === "image/png" ? "png" : "jpg";
        fd.append(
          "image",
          new File([render.data!.blob], `invoice.${ext}`, {
            type: render.data!.mime,
          })
        );
        fd.append("assessment", JSON.stringify(assessment));
        const r = await fetch("/api/invoice-annotate", {
          method: "POST",
          body: fd,
        });
        if (!r.ok) return; // silent — keep zone rendering
        const data = (await r.json()) as InvoiceAnnotateSuccess;
        if (cancelled) return;
        const next = new Map<InvoiceAssessmentKey, NormalizedBounds>();
        for (const a of data.annotations ?? []) {
          if (
            a.kind === "located" &&
            a.confidence === "high" &&
            isUsableBounds(a.bounds)
          ) {
            next.set(a.field, clampRect(a.bounds));
          }
        }
        setLocated(next);
      } catch {
        // silent — keep zone rendering
      } finally {
        if (!cancelled) setEnhancing(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [open, render.data, assessment]);

  // Build the resolved annotation list from the assessment (zone-first),
  // upgrading weak fields to located boxes where the model was confident.
  const annotations = useMemo<ResolvedAnnotation[]>(() => {
    const keys = Object.keys(assessment) as InvoiceAssessmentKey[];
    const problems = keys.filter(
      (k) => assessment[k]?.status === "weak" || assessment[k]?.status === "missing"
    );
    // Missing first, then weak — matches the result screen ordering.
    problems.sort((a, b) => {
      const order = { missing: 0, weak: 1, good: 2 } as const;
      return order[assessment[a].status] - order[assessment[b].status];
    });

    const suggestionFor = (k: InvoiceAssessmentKey) =>
      issuesSummary?.find((s) => s.field === k)?.suggestion;

    return problems.map((field, i) => {
      const status = assessment[field].status as "weak" | "missing";
      const zone = DEFAULT_ZONE_FOR_FIELD[field];
      const locatedBox = status === "weak" ? located.get(field) : undefined;
      return {
        id: i + 1,
        field,
        label: FIELD_LABELS[field],
        status,
        reason: assessment[field].reason,
        suggestion: suggestionFor(field),
        rect: locatedBox ?? ZONE_RECTS[zone],
        kind: locatedBox ? "located" : "zone",
        zone,
      };
    });
  }, [assessment, issuesSummary, located]);

  if (!open || !mounted) return null;

  const overlay = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Annotated invoice — what customs sees"
      className="fixed inset-0 z-[100] flex flex-col bg-neutral-900"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-3 text-white">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-white/60">
            What customs sees
          </p>
          <p className="truncate text-sm font-medium">{file.name}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close annotated view"
          className="inline-flex h-9 w-9 items-center justify-center rounded-full text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {/* Body: document (hero) + synced list */}
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* Document pane */}
        <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-auto bg-neutral-900 p-4 sm:p-8">
          {render.loading && (
            <div className="flex flex-col items-center gap-3 text-white">
              <Loader2 className="h-8 w-8 animate-spin motion-reduce:animate-none" />
              <p className="text-sm">Rendering invoice…</p>
            </div>
          )}
          {render.error && (
            <div className="max-w-sm border border-white/20 bg-white/5 p-4 text-center text-white">
              <p className="text-sm font-medium">Couldn&apos;t render this file.</p>
              <p className="mt-1 text-xs text-white/70">{render.error}</p>
              <button
                type="button"
                onClick={onClose}
                className="mt-3 text-xs text-white underline"
              >
                Use the issues list instead
              </button>
            </div>
          )}
          {render.data && (
            <DocumentWithHighlights
              src={render.data.src}
              annotations={annotations}
              activeId={activeId}
              onActivate={setActiveId}
            />
          )}
        </div>

        {/* Issues list */}
        <aside className="flex w-full shrink-0 flex-col border-t border-white/10 bg-white lg:w-[380px] lg:border-l lg:border-t-0">
          <div className="border-b border-surface-border px-5 py-4">
            <h2 className="text-base font-semibold text-text-primary">
              {annotations.length} thing
              {annotations.length === 1 ? "" : "s"} customs would flag
            </h2>
            <p className="mt-1 text-xs text-text-secondary">
              Highlights on the document show where each issue is, or the area
              where missing information belongs.
              {enhancing ? " Pinpointing exact locations…" : ""}
            </p>
          </div>

          <ol className="min-h-0 flex-1 overflow-y-auto p-3">
            {annotations.map((a) => (
              <li key={a.id}>
                <button
                  type="button"
                  onMouseEnter={() => setActiveId(a.id)}
                  onMouseLeave={() =>
                    setActiveId((cur) => (cur === a.id ? null : cur))
                  }
                  onFocus={() => setActiveId(a.id)}
                  onBlur={() =>
                    setActiveId((cur) => (cur === a.id ? null : cur))
                  }
                  aria-current={activeId === a.id}
                  className={`mb-1.5 flex w-full items-start gap-3 rounded-md border p-3 text-left transition-colors ${
                    activeId === a.id
                      ? "border-fedex-purple bg-fedex-purple-light"
                      : "border-transparent hover:bg-surface-secondary"
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${
                      a.status === "missing"
                        ? "bg-confidence-weak"
                        : "bg-confidence-ok"
                    }`}
                    aria-hidden="true"
                  >
                    {a.id}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-baseline gap-x-2">
                      <span className="text-sm font-medium text-text-primary">
                        {a.label}
                      </span>
                      <span
                        className={`text-[11px] font-semibold uppercase tracking-wide ${
                          a.status === "missing"
                            ? "text-confidence-weak"
                            : "text-confidence-ok"
                        }`}
                      >
                        {a.status === "missing" ? "Missing" : "Weak"}
                      </span>
                    </span>
                    <span className="mt-0.5 block text-xs text-text-secondary">
                      {a.reason}
                    </span>
                    {a.status === "missing" && (
                      <span className="mt-0.5 block text-xs text-text-muted">
                        Normally appears in the {ZONE_LABELS[a.zone!]}.
                      </span>
                    )}
                    {a.suggestion && (
                      <span className="mt-1 block text-xs text-text-primary">
                        <span className="font-medium">Suggestion: </span>
                        {a.suggestion}
                      </span>
                    )}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </aside>
      </div>
    </div>
  );

  return createPortal(overlay, document.body);
}

/**
 * The invoice image plus an absolutely-positioned highlight layer.
 *
 * The wrapper shrink-wraps the image: the <img> uses only max-height/max-width
 * (preserving aspect ratio), so its rendered box equals the painted image with
 * no letterboxing. The wrapper therefore exactly bounds the image, and the
 * absolute inset-0 highlight layer lines up with normalized rectangles — no JS
 * measurement of letterbox offsets needed.
 */
function DocumentWithHighlights({
  src,
  annotations,
  activeId,
  onActivate,
}: {
  src: string;
  annotations: ResolvedAnnotation[];
  activeId: number | null;
  onActivate: (id: number | null) => void;
}) {
  // Assign each annotation a "slot" among others sharing its exact rectangle,
  // so pins on a shared zone fan out horizontally instead of overlapping.
  const pinSlots = useMemo(() => {
    const counts = new Map<string, number>();
    const slots = new Map<number, number>();
    for (const a of annotations) {
      const key = `${a.rect.x},${a.rect.y},${a.rect.width},${a.rect.height}`;
      const n = counts.get(key) ?? 0;
      slots.set(a.id, n);
      counts.set(key, n + 1);
    }
    return slots;
  }, [annotations]);

  return (
    <div className="relative inline-block max-h-full max-w-full leading-none shadow-2xl">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt="Uploaded invoice"
        className="block max-h-full max-w-full"
      />

      {/* Highlight layer */}
      <div className="pointer-events-none absolute inset-0">
        {annotations.map((a) => {
          const isActive = activeId === a.id;
          const color =
            a.status === "missing"
              ? "rgb(222,0,46)" // confidence-weak
              : "rgb(247,177,24)"; // confidence-ok
          // Fan out pins when several fields share the same region so their
          // numbers don't stack on the same corner.
          const rectKey = `${a.rect.x},${a.rect.y},${a.rect.width},${a.rect.height}`;
          const pinSlot = pinSlots.get(a.id) ?? 0;
          return (
            <button
              key={a.id}
              type="button"
              onMouseEnter={() => onActivate(a.id)}
              onMouseLeave={() => onActivate(null)}
              onFocus={() => onActivate(a.id)}
              onBlur={() => onActivate(null)}
              onClick={() => onActivate(a.id)}
              aria-label={`${a.label}: ${a.reason}`}
              data-rect={rectKey}
              className="pointer-events-auto absolute transition-all duration-200 focus-visible:outline-none motion-reduce:transition-none"
              style={{
                left: `${a.rect.x * 100}%`,
                top: `${a.rect.y * 100}%`,
                width: `${a.rect.width * 100}%`,
                height: `${a.rect.height * 100}%`,
                border: `2px ${a.kind === "zone" ? "dashed" : "solid"} ${color}`,
                background: isActive
                  ? `${color.replace("rgb", "rgba").replace(")", ",0.22)")}`
                  : `${color.replace("rgb", "rgba").replace(")", ",0.10)")}`,
                boxShadow: isActive ? `0 0 0 3px ${color}` : "none",
                zIndex: isActive ? 30 : 10 + pinSlot,
              }}
            >
              {/* Numbered pin, fanned along the top edge by pin slot. */}
              <span
                className="absolute -top-3 flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold text-white shadow"
                style={{
                  left: `calc(-0.75rem + ${pinSlot * 1.75}rem)`,
                  background: color,
                }}
              >
                {a.id}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
