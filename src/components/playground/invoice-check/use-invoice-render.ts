"use client";

import { useEffect, useState } from "react";

export interface RenderedInvoice {
  /** PNG/JPG data URL (PDFs) or object URL (images) suitable for an <img src>. */
  src: string;
  /** Source MIME type of the rendered output: image/png for rasterized PDFs, the
   *  original mime for already-image files. */
  mime: "image/png" | "image/jpeg";
  width: number;
  height: number;
  /** A Blob version of `src`, suitable for posting as multipart form data. */
  blob: Blob;
}

interface State {
  data: RenderedInvoice | null;
  loading: boolean;
  error: string | null;
}

/**
 * Renders an invoice File into a single page-1 image suitable for the
 * annotated overlay. PDFs are rasterized to PNG via pdfjs-dist (lazy
 * imported). Image files are returned as-is via an object URL.
 *
 * Returns null state until a file is provided; toggles loading while a
 * PDF renders.
 */
export function useInvoiceRender(file: File | null): State {
  const [state, setState] = useState<State>({
    data: null,
    loading: false,
    error: null,
  });

  useEffect(() => {
    if (!file) {
      setState({ data: null, loading: false, error: null });
      return;
    }

    let cancelled = false;
    let createdObjectUrl: string | null = null;
    setState({ data: null, loading: true, error: null });

    const run = async () => {
      try {
        if (file.type === "image/png" || file.type === "image/jpeg") {
          const objectUrl = URL.createObjectURL(file);
          createdObjectUrl = objectUrl;
          const dims = await readImageDimensions(objectUrl);
          if (cancelled) return;
          setState({
            data: {
              src: objectUrl,
              mime: file.type,
              width: dims.width,
              height: dims.height,
              blob: file,
            },
            loading: false,
            error: null,
          });
          return;
        }

        if (file.type === "application/pdf") {
          const rendered = await renderPdfFirstPage(file);
          if (cancelled) return;
          setState({
            data: rendered,
            loading: false,
            error: null,
          });
          return;
        }

        throw new Error(`Unsupported file type: ${file.type}`);
      } catch (e) {
        if (cancelled) return;
        setState({
          data: null,
          loading: false,
          error: e instanceof Error ? e.message : "Failed to render the invoice.",
        });
      }
    };

    run();

    return () => {
      cancelled = true;
      if (createdObjectUrl) URL.revokeObjectURL(createdObjectUrl);
    };
  }, [file]);

  return state;
}

function readImageDimensions(
  src: string
): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => reject(new Error("Could not read image dimensions."));
    img.src = src;
  });
}

// Cached promise so pdfjs-dist is only imported once.
let pdfjsPromise: Promise<typeof import("pdfjs-dist")> | null = null;

async function getPdfjs() {
  if (!pdfjsPromise) {
    pdfjsPromise = import("pdfjs-dist").then((mod) => {
      // Point the worker at the file we copied into /public.
      // Using the min build keeps the worker payload small.
      mod.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
      return mod;
    });
  }
  return pdfjsPromise;
}

async function renderPdfFirstPage(file: File): Promise<RenderedInvoice> {
  const pdfjs = await getPdfjs();
  const arrayBuffer = await file.arrayBuffer();
  const doc = await pdfjs.getDocument({ data: arrayBuffer }).promise;
  const page = await doc.getPage(1);

  // Target ~1600px on the long edge so coordinates have enough resolution
  // without making the resulting PNG huge.
  const viewport = page.getViewport({ scale: 1 });
  const longEdge = Math.max(viewport.width, viewport.height);
  const scale = Math.min(1600 / longEdge, 3);
  const scaled = page.getViewport({ scale });

  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(scaled.width);
  canvas.height = Math.ceil(scaled.height);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2d context unavailable.");

  await page.render({
    canvasContext: ctx,
    viewport: scaled,
    // pdfjs v5 requires this on the render params for typed callers
    canvas,
  } as Parameters<typeof page.render>[0]).promise;

  const blob: Blob = await new Promise((resolve, reject) => {
    canvas.toBlob((b) => {
      if (b) resolve(b);
      else reject(new Error("Could not export rendered PDF page."));
    }, "image/png");
  });
  const src = URL.createObjectURL(blob);

  return {
    src,
    mime: "image/png",
    width: canvas.width,
    height: canvas.height,
    blob,
  };
}
