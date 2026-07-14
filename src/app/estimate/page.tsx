"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Header } from "@/components/layout/header";
import { AppShell } from "@/components/layout/app-shell";
import { Skeleton } from "@/components/ui/skeleton";
import { LearnProvider } from "@/lib/learn-context";
import { useAuth } from "@/lib/auth-context";
import { track } from "@/lib/track";
import { useEstimate, type EstimateLayout } from "@/components/estimate/use-estimate";
import { EstimateTwoColumn } from "@/components/estimate/estimate-two-column";
import { EstimateStacked } from "@/components/estimate/estimate-stacked";
import { EstimateWizard } from "@/components/estimate/estimate-wizard";
import {
  EstimateTweaksToggle,
  EstimateTweaksPanel,
} from "@/components/estimate/estimate-tweaks";

const LAYOUT_KEY = "cp-estimate-layout";

export default function EstimatePage() {
  const { user, ready } = useAuth();
  const router = useRouter();

  const [layout, setLayoutState] = useState<EstimateLayout>("two-column");
  const [tweaksOpen, setTweaksOpen] = useState(false);
  const est = useEstimate();

  // Redirect unauthenticated visitors to sign-in (once auth has hydrated).
  useEffect(() => {
    if (ready && !user) router.replace("/signin");
  }, [ready, user, router]);

  // Restore saved layout preference.
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(LAYOUT_KEY) as EstimateLayout | null;
      if (saved === "two-column" || saved === "wizard" || saved === "stacked") {
        setLayoutState(saved);
      }
    } catch {
      /* ignore */
    }
  }, []);

  const setLayout = (next: EstimateLayout) => {
    setLayoutState(next);
    try {
      window.localStorage.setItem(LAYOUT_KEY, next);
    } catch {
      /* ignore */
    }
    track("estimate_layout_change", { layout: next });
  };

  // Auth still hydrating, or redirecting away — show a light placeholder.
  if (!ready || !user) {
    return (
      <main className="min-h-screen">
        <Header />
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-4">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-64 w-full" />
        </div>
      </main>
    );
  }

  return (
    <LearnProvider>
      <AppShell
        headerActions={
          <EstimateTweaksToggle
            open={tweaksOpen}
            onToggle={() => setTweaksOpen((o) => !o)}
          />
        }
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 md:py-10">
          {/* Intro */}
          <div className="mb-8">
            <h1 className="text-3xl md:text-4xl font-light text-text-primary">
              Duty &amp; Tax Estimator
            </h1>
            <p className="mt-2 text-sm md:text-base text-text-secondary max-w-2xl">
              Signed in as {user.email}. Get a more accurate landed-cost
              estimate using full shipment and product details — ready to turn
              into a shipment.
            </p>
          </div>

          {layout === "two-column" && <EstimateTwoColumn est={est} />}
          {layout === "stacked" && <EstimateStacked est={est} />}
          {layout === "wizard" && <EstimateWizard est={est} />}
        </div>
      </AppShell>

      <EstimateTweaksPanel
        open={tweaksOpen}
        onClose={() => setTweaksOpen(false)}
        layout={layout}
        onChange={setLayout}
      />
    </LearnProvider>
  );
}
