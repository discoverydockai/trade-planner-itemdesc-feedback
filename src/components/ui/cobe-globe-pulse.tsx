"use client";

import { useEffect, useRef } from "react";
import createGlobe from "cobe";

interface PulseMarker {
  id: string;
  location: [number, number];
  delay: number;
}

interface GlobePulseProps {
  markers?: PulseMarker[];
  className?: string;
  speed?: number;
}

// FedEx purple #4D148C normalized to [0..1] RGB for cobe
const FEDEX_PURPLE: [number, number, number] = [0.302, 0.078, 0.549];

// Key international trade hubs — Amsterdam, Memphis, Shanghai, São Paulo
const defaultMarkers: PulseMarker[] = [
  { id: "pulse-1", location: [52.3676, 4.9041], delay: 0 },       // Amsterdam
  { id: "pulse-2", location: [35.1495, -90.049], delay: 0.5 },    // Memphis
  { id: "pulse-3", location: [31.2304, 121.4737], delay: 1 },     // Shanghai
  { id: "pulse-4", location: [-23.5505, -46.6333], delay: 1.5 },  // São Paulo
];

export function GlobePulse({
  markers = defaultMarkers,
  className = "",
  speed = 0.0008,
}: GlobePulseProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isPausedRef = useRef(false);

  useEffect(() => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;
    let globe: ReturnType<typeof createGlobe> | null = null;
    let animationId: number;
    let phi = 0;

    function init() {
      const width = canvas.offsetWidth;
      if (width === 0 || globe) return;

      globe = createGlobe(canvas, {
        devicePixelRatio: Math.min(window.devicePixelRatio || 1, 2),
        width,
        height: width,
        phi: 0,
        theta: 0.2,
        dark: 0,
        diffuse: 0,
        mapSamples: 16000,
        mapBrightness: 1.2,
        baseColor: [1, 1, 1],
        markerColor: FEDEX_PURPLE,
        glowColor: [1, 1, 1],
        markers: [],
      });
      function animate() {
        if (!isPausedRef.current) phi += speed;
        globe!.update({
          phi,
          theta: 0.2,
        });
        animationId = requestAnimationFrame(animate);
      }
      animate();
      setTimeout(() => {
        if (canvas) canvas.style.opacity = "1";
      });
    }

    if (canvas.offsetWidth > 0) {
      init();
    } else {
      const ro = new ResizeObserver((entries) => {
        if (entries[0]?.contentRect.width > 0) {
          ro.disconnect();
          init();
        }
      });
      ro.observe(canvas);
    }

    return () => {
      if (animationId) cancelAnimationFrame(animationId);
      if (globe) globe.destroy();
    };
  }, [markers, speed]);

  return (
    <div
      className={`relative aspect-square select-none pointer-events-none ${className}`}
      aria-hidden="true"
    >
      <canvas
        ref={canvasRef}
        style={{
          width: "100%",
          height: "100%",
          opacity: 0,
          transition: "opacity 1.2s ease",
          borderRadius: "50%",
          touchAction: "none",
          pointerEvents: "none",
          // Tint the rendered grey dots toward #D5DAE2 (cool blue-grey)
          filter: "hue-rotate(200deg) saturate(0.45) brightness(1.15)",
        }}
      />
    </div>
  );
}
