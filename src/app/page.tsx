"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { SearchHero } from "@/components/playground/search-hero";
import { InputPanel } from "@/components/playground/input-panel";
import { ResultsPanel } from "@/components/playground/results-panel";
import { SearchProgress } from "@/components/playground/search-progress";
import { StackedView } from "@/components/playground/stacked-view";
import { VideoModal } from "@/components/playground/video-modal";
import {
  GuidedWalkthrough,
  type WalkthroughAnswers,
} from "@/components/playground/guided-walkthrough";
import { WalkthroughSummary } from "@/components/playground/walkthrough-summary";
import { InvoiceCheck } from "@/components/playground/invoice-check/invoice-check";
import type { SearchMode } from "@/components/playground/search-tabs";
import { ShipmentTicker } from "@/components/playground/shipment-ticker";
import { type Tweaks } from "@/components/playground/tweaks-panel";
import { deriveStatus } from "@/components/playground/description-feedback";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { LearnProvider } from "@/lib/learn-context";
import { LearnToggle } from "@/components/learn/learn-toggle";
import { inferOriginCountryName } from "@/lib/locale";
import type { Provider } from "@/lib/providers/types";
import type {
  ClassifyResponse,
  DescribeResponse,
  DutiesResponse,
  DocumentsResponse,
  ScrapeResponse,
  GreenlightResponse,
  InvoiceCheckResponse,
  InvoiceLineItem,
  CommodityResult,
  MultiCommodityResult,
  CommodityDocument,
} from "@/lib/types";
import { MultiCommodityPanel } from "@/components/playground/multi-commodity/multi-commodity-panel";
import {
  computeTotals,
  mergeDocuments,
  recalcItem,
  vatRateFor,
} from "@/components/playground/multi-commodity/commodity-math";

async function fetchJson<T>(url: string, body: unknown): Promise<T> {
  const r = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!r.ok) {
    let msg = `${url} returned ${r.status}`;
    try {
      const errBody = (await r.json()) as { error?: string };
      if (errBody?.error) msg = errBody.error;
    } catch {
      // non-JSON response, keep the default message
    }
    throw new Error(msg);
  }
  return r.json();
}

function isUrl(text: string): boolean {
  return /^https?:\/\//i.test(text.trim()) || /^www\./i.test(text.trim());
}

export default function Home() {
  const [searchQuery, setSearchQuery] = useState("");
  const [productDescription, setProductDescription] = useState("");
  const [origin, setOrigin] = useState("Netherlands");
  const [destination, setDestination] = useState("United States");
  const [value, setValue] = useState(0);
  const [countryOfOrigin, setCountryOfOrigin] = useState("");
  const [valueAutoFilled, setValueAutoFilled] = useState(false);
  const [countryAutoFilled, setCountryAutoFilled] = useState(false);

  const [classification, setClassification] = useState<ClassifyResponse | null>(null);
  const [classificationLoading, setClassificationLoading] = useState(false);
  const [descriptionStrength, setDescriptionStrength] = useState<DescribeResponse | null>(null);
  const [descriptionLoading, setDescriptionLoading] = useState(false);
  // Inline "revalidating in the refine panel" flag, independent of
  // descriptionLoading so it never feeds the hero SearchProgress strip.
  const [descriptionValidating, setDescriptionValidating] = useState(false);
  const [duties, setDuties] = useState<DutiesResponse | null>(null);
  const [dutiesLoading, setDutiesLoading] = useState(false);
  const [documents, setDocuments] = useState<DocumentsResponse | null>(null);
  const [documentsLoading, setDocumentsLoading] = useState(false);
  const [greenlight, setGreenlight] = useState<GreenlightResponse | null>(null);
  const [greenlightLoading, setGreenlightLoading] = useState(false);
  // URL search mode is disabled for the user test; the scrape flow below
  // still sets this, but nothing renders it.
  const [, setUrlError] = useState<string | null>(null);

  const [hasSearched, setHasSearched] = useState(false);
  // Provider is pinned to Zonos for the unmoderated user test; the
  // ProviderToggle UI is intentionally not rendered.
  const provider: Provider = "zonos";
  // Tweaks are pinned to their defaults for the user test; the TweaksToggle /
  // TweaksPanel UI is intentionally not rendered.
  const [tweaks] = useState<Tweaks>({
    showGreenlight: false,
    layout: "two-column",
    commodityView: "summary-rows",
    hintStyle: "text",
  });
  const [multiCommodity, setMultiCommodity] =
    useState<MultiCommodityResult | null>(null);
  const latestClassification = useRef<ClassifyResponse | null>(null);

  const [mode, setMode] = useState<SearchMode>("product");
  const [videoModalOpen, setVideoModalOpen] = useState(false);
  const [walkthroughActive, setWalkthroughActive] = useState(false);
  const [walkthroughSummary, setWalkthroughSummary] =
    useState<WalkthroughAnswers | null>(null);
  const [invoiceMode, setInvoiceMode] = useState(false);
  const [invoiceResult, setInvoiceResult] =
    useState<InvoiceCheckResponse | null>(null);
  const [invoiceLineNote, setInvoiceLineNote] = useState<{
    description: string;
    lineCount: number;
  } | null>(null);
  const [pendingSearch, setPendingSearch] = useState<string | null>(null);
  const completionTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Description validation (Zonos customsDescriptionValidate) bookkeeping:
  // a sequence number so stale in-flight responses are dropped, the last
  // validated text so unchanged input doesn't re-fire, and the debounce timer
  // for edits in the refine panel.
  const validateSeq = useRef(0);
  const lastValidated = useRef("");
  const validateTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (completionTimer.current) clearTimeout(completionTimer.current);
      if (validateTimer.current) clearTimeout(validateTimer.current);
    };
  }, []);

  // Validate the description and apply the result only if no newer validation
  // has started since. Fails silent (spec): errors log to the console and the
  // previous feedback card stays in place.
  const runValidation = useCallback(
    (text: string) => {
      const seq = ++validateSeq.current;
      lastValidated.current = text;
      setDescriptionValidating(true);
      fetchJson<DescribeResponse>(`/api/describe?provider=${provider}`, {
        description: text,
      })
        .then((data) => {
          if (seq !== validateSeq.current) return; // a newer request superseded this one
          setDescriptionStrength(data);
          setDescriptionLoading(false);
          setDescriptionValidating(false);
        })
        .catch((err) => {
          console.error("Description validation failed:", err);
          if (seq === validateSeq.current) {
            setDescriptionLoading(false);
            setDescriptionValidating(false);
          }
        });
    },
    [provider]
  );

  // On first render, infer the "From" country from the user's environment.
  // We prefer the IANA time zone (best signal for physical location) over
  // navigator.language, which is often "en-GB" or "en-US" even for users
  // outside those countries. See src/lib/locale.ts.
  useEffect(() => {
    const name = inferOriginCountryName();
    if (name) setOrigin(name);
  }, []);

  // Clear provider-specific state when switching. Description strength exists
  // for both providers (Claude prompt / Zonos classification readiness) but the
  // assessments differ, so drop it on any switch. Zonos → also drop Claude-only
  // documents; Claude → drop Zonos-only Greenlight. Duties stay since they work
  // with both providers.
  useEffect(() => {
    setDescriptionStrength(null);
    setDescriptionLoading(false);
    setDescriptionValidating(false);
    if (provider === "zonos") {
      setDocuments(null);
      setDocumentsLoading(false);
    } else {
      setGreenlight(null);
      setGreenlightLoading(false);
    }
  }, [provider]);

  const recalculateDependents = useCallback(
    (overrides?: { origin?: string; destination?: string; value?: number; countryOfOrigin?: string }) => {
      const hsCode = latestClassification.current?.hsCode;
      if (!hsCode || !productDescription.trim()) return;

      const isZonos = provider === "zonos";
      const o = overrides?.origin ?? origin;
      const d = overrides?.destination ?? destination;
      const v = overrides?.value ?? value;
      const coo = overrides?.countryOfOrigin ?? countryOfOrigin;

      // Duties work for both providers (Zonos landed cost + Claude)
      setDutiesLoading(true);
      fetchJson<DutiesResponse>(`/api/duties?provider=${provider}`, {
        description: productDescription, hsCode, origin: o, destination: d,
        value: v, currency: "USD", countryOfOrigin: coo,
      })
        .then((data) => { setDuties(data); setDutiesLoading(false); })
        .catch(() => setDutiesLoading(false));

      // Documents are Claude-only
      if (!isZonos) {
        setDocumentsLoading(true);
        fetchJson<DocumentsResponse>("/api/documents", {
          origin: o, destination: d, hsCode, description: productDescription,
        })
          .then((data) => { setDocuments(data); setDocumentsLoading(false); })
          .catch(() => setDocumentsLoading(false));
      }

      // Greenlight is Zonos-only
      if (isZonos) {
        setGreenlightLoading(true);
        fetchJson<GreenlightResponse>("/api/greenlight", {
          description: productDescription, hsCode, origin: o, destination: d,
          value: v, currency: "USD", countryOfOrigin: coo,
        })
          .then((data) => { setGreenlight(data); setGreenlightLoading(false); })
          .catch(() => setGreenlightLoading(false));
      }
    },
    [productDescription, origin, destination, value, countryOfOrigin, provider]
  );

  const runSearch = useCallback(
    async (query: string, overrideValue?: number, overrideCountry?: string) => {
      const isZonos = provider === "zonos";

      setClassificationLoading(true);
      setDutiesLoading(true);
      setClassification(null);
      setDuties(null);

      // Description validation works for both providers; keep any previous
      // feedback card visible until the new result arrives (no flicker).
      setDescriptionLoading(true);
      if (!isZonos) {
        setDocumentsLoading(true);
        setDocuments(null);
      }

      // Greenlight is Zonos-only
      if (isZonos) {
        setGreenlightLoading(true);
        setGreenlight(null);
      }

      const currentValue = overrideValue ?? value;
      const currentCountry = overrideCountry ?? countryOfOrigin;

      const classifyPromise = fetchJson<ClassifyResponse>(`/api/classify?provider=${provider}`, {
        description: query, countryOfOrigin: currentCountry || undefined,
      })
        .then((data) => {
          setClassification(data);
          setClassificationLoading(false);
          latestClassification.current = data;
          if (data.estimatedValueUSD && (isZonos || currentValue === 0)) {
            setValue(data.estimatedValueUSD);
            setValueAutoFilled(true);
          }
          if (data.likelyCountryOfOrigin && (isZonos || !currentCountry)) {
            setCountryOfOrigin(data.likelyCountryOfOrigin);
            setCountryAutoFilled(true);
          }
          return data;
        })
        .catch(() => { setClassificationLoading(false); return null; });

      // Description validation — both providers (Zonos: classification readiness)
      runValidation(query);

      const classResult = await classifyPromise;
      if (!classResult?.hsCode) {
        setDutiesLoading(false);
        if (!isZonos) setDocumentsLoading(false);
        if (isZonos) setGreenlightLoading(false);
        return;
      }

      // Mirror the state-update logic inside classifyPromise.then so
      // downstream fetches use the *same* value/country that was just pushed
      // into state. Without this, a Zonos search after a previous search
      // would fire Duties + Greenlight with the prior run's values because
      // `currentValue` / `currentCountry` captured the pre-classify closure.
      const dutiesValue =
        classResult.estimatedValueUSD && (isZonos || currentValue === 0)
          ? classResult.estimatedValueUSD
          : currentValue || 1000;
      const dutiesCountry =
        classResult.likelyCountryOfOrigin && (isZonos || !currentCountry)
          ? classResult.likelyCountryOfOrigin
          : currentCountry || classResult.likelyCountryOfOrigin || "";

      fetchJson<DutiesResponse>(`/api/duties?provider=${provider}`, {
        description: query, hsCode: classResult.hsCode, origin, destination,
        value: dutiesValue, currency: "USD", countryOfOrigin: dutiesCountry,
      })
        .then((data) => { setDuties(data); setDutiesLoading(false); })
        .catch(() => setDutiesLoading(false));

      // Documents — Claude-only
      if (!isZonos) {
        fetchJson<DocumentsResponse>("/api/documents", {
          origin, destination, hsCode: classResult.hsCode, description: query,
        })
          .then((data) => { setDocuments(data); setDocumentsLoading(false); })
          .catch(() => setDocumentsLoading(false));
      }

      // Greenlight — Zonos-only
      if (isZonos) {
        fetchJson<GreenlightResponse>("/api/greenlight", {
          description: query, hsCode: classResult.hsCode, origin, destination,
          value: dutiesValue, currency: "USD", countryOfOrigin: dutiesCountry,
        })
          .then((data) => { setGreenlight(data); setGreenlightLoading(false); })
          .catch(() => setGreenlightLoading(false));
      }
    },
    [origin, destination, value, countryOfOrigin, provider, runValidation]
  );

  // HS Code mode: user entered a raw HS code (e.g. "2204.21"). Skip the
  // description-based classify path and call /api/hs-lookup which uses
  // Zonos's hsCodeFragments query or Claude's classify prompt depending
  // on provider. Description strength is skipped (no description to rate);
  // duties and documents still fire using the resolved HS code.
  const runHsLookup = useCallback(
    async (hsCode: string) => {
      const isZonos = provider === "zonos";

      setClassificationLoading(true);
      setDutiesLoading(true);
      setClassification(null);
      setDuties(null);

      if (!isZonos) {
        setDocumentsLoading(true);
        setDocuments(null);
      }
      if (isZonos) {
        setGreenlightLoading(true);
        setGreenlight(null);
      }
      // No description strength for HS code mode
      setDescriptionStrength(null);
      setDescriptionLoading(false);
      setDescriptionValidating(false);

      let classResult: ClassifyResponse | null = null;
      try {
        classResult = await fetchJson<ClassifyResponse>(
          `/api/hs-lookup?provider=${provider}`,
          { hsCode }
        );
        setClassification(classResult);
        setClassificationLoading(false);
        latestClassification.current = classResult;
      } catch {
        setClassificationLoading(false);
        setDutiesLoading(false);
        if (!isZonos) setDocumentsLoading(false);
        if (isZonos) setGreenlightLoading(false);
        return;
      }

      if (!classResult?.hsCode) {
        setDutiesLoading(false);
        if (!isZonos) setDocumentsLoading(false);
        if (isZonos) setGreenlightLoading(false);
        return;
      }

      // Fire duties with the looked-up HS code.
      const dutiesValue = value || 1000;
      const dutiesCountry = countryOfOrigin || "";

      fetchJson<DutiesResponse>(`/api/duties?provider=${provider}`, {
        description: classResult.hsDescription || hsCode,
        hsCode: classResult.hsCode,
        origin,
        destination,
        value: dutiesValue,
        currency: "USD",
        countryOfOrigin: dutiesCountry,
      })
        .then((data) => { setDuties(data); setDutiesLoading(false); })
        .catch(() => setDutiesLoading(false));

      // Documents — Claude-only
      if (!isZonos) {
        fetchJson<DocumentsResponse>("/api/documents", {
          origin,
          destination,
          hsCode: classResult.hsCode,
          description: classResult.hsDescription || hsCode,
        })
          .then((data) => { setDocuments(data); setDocumentsLoading(false); })
          .catch(() => setDocumentsLoading(false));
      }

      // Greenlight — Zonos-only
      if (isZonos) {
        fetchJson<GreenlightResponse>("/api/greenlight", {
          description: classResult.hsDescription || hsCode,
          hsCode: classResult.hsCode,
          origin,
          destination,
          value: dutiesValue,
          currency: "USD",
          countryOfOrigin: dutiesCountry,
        })
          .then((data) => { setGreenlight(data); setGreenlightLoading(false); })
          .catch(() => setGreenlightLoading(false));
      }
    },
    [origin, destination, value, countryOfOrigin, provider]
  );

  // Multi-commodity orchestration: classify + duties per item in parallel,
  // documents per unique HS code, merged into one MultiCommodityResult.
  // Currently unwired — the "Add commodity" entry point is hidden for the
  // user test — but kept so the flow can be restored afterwards.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const runMultiSearch = useCallback(
    async (lines: InvoiceLineItem[]) => {
      const safe = lines.slice(0, 10);
      const vatRate = vatRateFor(destination);
      const currency = "USD";

      const seed: CommodityResult[] = safe.map((li, idx) => ({
        id: idx + 1,
        description: li.description ?? "",
        hsCode: li.hsCode ?? "",
        origin: li.countryOfOrigin ?? "",
        value: li.unitValue ?? 0,
        currency,
        dutyRate: 0,
        duty: 0,
        vat: 0,
        itemTotal: 0,
        documentKeys: [],
        classifyLoading: !li.hsCode,
        dutiesLoading: true,
      }));

      let working: CommodityResult[] = seed.map((it) =>
        recalcItem(it, vatRate)
      );

      const renderResult = (
        nextItems: CommodityResult[],
        docs?: CommodityDocument[]
      ) => {
        working = nextItems;
        setMultiCommodity((prev) => ({
          items: nextItems,
          totals: computeTotals(nextItems, currency),
          documents: docs ?? prev?.documents ?? [],
          destination,
          vatRate,
        }));
      };

      renderResult(working, []);

      const perItemDocs: Array<{ id: number; documents: CommodityDocument[] }> =
        [];

      await Promise.all(
        safe.map(async (li, idx) => {
          const id = idx + 1;
          const description = li.description ?? "";
          const countryOfOrigin = li.countryOfOrigin || undefined;
          let hsCode = li.hsCode ?? "";
          let hsDescription: string | undefined;

          if (!hsCode) {
            try {
              const cls = await fetchJson<ClassifyResponse>(
                `/api/classify?provider=${provider}`,
                { description, countryOfOrigin }
              );
              hsCode = cls.hsCode;
              hsDescription = cls.hsDescription;
              working = working.map((it) =>
                it.id === id
                  ? recalcItem(
                      {
                        ...it,
                        hsCode,
                        hsDescription,
                        origin: it.origin || cls.likelyCountryOfOrigin || "",
                        value:
                          it.value > 0
                            ? it.value
                            : cls.estimatedValueUSD ?? it.value,
                        classifyLoading: false,
                      },
                      vatRate
                    )
                  : it
              );
              renderResult(working);
            } catch {
              working = working.map((it) =>
                it.id === id
                  ? { ...it, classifyLoading: false, dutiesLoading: false }
                  : it
              );
              renderResult(working);
              return;
            }
          }

          if (!hsCode) {
            working = working.map((it) =>
              it.id === id
                ? { ...it, dutiesLoading: false, classifyLoading: false }
                : it
            );
            renderResult(working);
            return;
          }

          const itemForValue = working.find((it) => it.id === id);
          const dutyValue = itemForValue?.value || 100;

          // Duties
          const dutiesPromise = fetchJson<DutiesResponse>(
            `/api/duties?provider=${provider}`,
            {
              description,
              hsCode,
              origin,
              destination,
              value: dutyValue,
              currency,
              countryOfOrigin,
            }
          )
            .then((d) => {
              const rateMatch = d.dutyRate?.match(/([\d.]+)/);
              const rate = rateMatch ? parseFloat(rateMatch[1]) : 0;
              working = working.map((it) =>
                it.id === id
                  ? recalcItem(
                      { ...it, dutyRate: rate, dutiesLoading: false },
                      vatRate
                    )
                  : it
              );
              renderResult(working);
            })
            .catch(() => {
              working = working.map((it) =>
                it.id === id ? { ...it, dutiesLoading: false } : it
              );
              renderResult(working);
            });

          // Documents (Claude path returns docs; Zonos may not)
          const docsPromise = fetchJson<DocumentsResponse>("/api/documents", {
            origin,
            destination,
            hsCode,
            description,
          })
            .then((d) => {
              const docs: CommodityDocument[] = (d.requiredDocuments ?? []).map(
                (rd) => ({
                  key: rd.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
                  name: rd.name,
                  short: rd.description || rd.whyNeeded || "",
                  required: /commercial invoice|packing list/i.test(rd.name),
                  triggeredByIds: [],
                  formUrl: rd.formUrl,
                })
              );
              perItemDocs.push({ id, documents: docs });
            })
            .catch(() => {
              perItemDocs.push({ id, documents: [] });
            });

          await Promise.all([dutiesPromise, docsPromise]);
        })
      );

      const merged = mergeDocuments(perItemDocs);
      renderResult(working, merged);
    },
    [destination, origin, provider]
  );

  const handleSearch = (query: string, searchMode?: SearchMode) => {
    setProductDescription(query);
    setHasSearched(true);
    setInvoiceLineNote(null);
    setMultiCommodity(null);

    // Explicit URL mode, or auto-detect URL when no mode is given
    if (searchMode === "url" || (searchMode === undefined && isUrl(query))) {
      handleUrlScrape(query);
    } else if (searchMode === "hs") {
      runHsLookup(query);
    } else {
      runSearch(query);
    }
  };

  // Walkthrough completion: fill the inputs, then trigger the search on a
  // later render so runSearch closes over the answered origin/destination —
  // the exact code path a typed search uses. Country of origin is not asked
  // in v2; the AI pipeline auto-estimates it from the description.
  const handleWalkthroughComplete = (a: WalkthroughAnswers) => {
    setMode("product");
    setSearchQuery(a.description);
    setOrigin(a.from);
    setDestination(a.to);
    setValue(a.value ?? 0);
    setValueAutoFilled(false);
    setWalkthroughSummary(a);
    // Brief pause so the user sees the (disabled) search inputs fill in.
    completionTimer.current = setTimeout(() => {
      setWalkthroughActive(false);
      setPendingSearch(a.description);
    }, 800);
  };

  const handleWalkthroughSkip = (a: WalkthroughAnswers) => {
    if (completionTimer.current) clearTimeout(completionTimer.current);
    setPendingSearch(null);
    setWalkthroughSummary(null);
    setMode("product");
    if (a.description) setSearchQuery(a.description);
    setOrigin(a.from);
    if (a.to) setDestination(a.to);
    if (a.value !== null) {
      setValue(a.value);
      setValueAutoFilled(false);
    }
    setWalkthroughActive(false);
  };

  const handleEditSearch = () => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    searchInputRef.current?.scrollIntoView({
      block: "center",
      behavior: reduced ? "auto" : "smooth",
    });
    searchInputRef.current?.focus();
  };

  useEffect(() => {
    if (pendingSearch == null) return;
    const query = pendingSearch;
    setPendingSearch(null);
    handleSearch(query, "product");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingSearch]);

  const handleUrlScrape = async (url: string) => {
    setUrlError(null);
    setClassificationLoading(true);
    setDescriptionLoading(true);
    setDutiesLoading(true);
    setDocumentsLoading(true);

    try {
      const data = await fetchJson<ScrapeResponse>("/api/scrape", { url });
      const desc = data.description || "";
      setProductDescription(desc);
      setSearchQuery(desc);

      if (data.estimatedValueUSD) {
        setValue(data.estimatedValueUSD);
        setValueAutoFilled(true);
      }
      if (data.likelyCountryOfOrigin) {
        setCountryOfOrigin(data.likelyCountryOfOrigin);
        setCountryAutoFilled(true);
      }

      if (desc) {
        runSearch(desc, data.estimatedValueUSD, data.likelyCountryOfOrigin);
      } else {
        setUrlError("The page didn't return a usable product description. Try a different URL.");
        setClassificationLoading(false);
        setDescriptionLoading(false);
        setDutiesLoading(false);
        setDocumentsLoading(false);
      }
    } catch (e) {
      const message =
        e instanceof Error ? e.message : "Could not extract product info from this URL";
      setUrlError(message);
      setClassificationLoading(false);
      setDescriptionLoading(false);
      setDutiesLoading(false);
      setDocumentsLoading(false);
    }
  };

  // Edits in the refine panel re-validate the description (debounced) without
  // re-running the whole search; blur still triggers the full re-search below.
  const handleProductChange = (text: string) => {
    setProductDescription(text);
    if (validateTimer.current) clearTimeout(validateTimer.current);
    const trimmed = text.trim();
    if (trimmed.length < 3 || trimmed === lastValidated.current) return;
    validateTimer.current = setTimeout(() => runValidation(trimmed), 900);
  };

  const handleProductBlur = () => {
    // Cancel any debounce a prior keystroke scheduled, so the full re-search
    // below doesn't get shadowed by a duplicate /api/describe firing ~900ms later.
    if (validateTimer.current) clearTimeout(validateTimer.current);
    if (hasSearched && productDescription.trim()) {
      runSearch(productDescription);
    }
  };

  const handleOriginChange = (val: string) => {
    setOrigin(val);
    if (hasSearched) recalculateDependents({ origin: val });
  };

  const handleDestinationChange = (val: string) => {
    setDestination(val);
    if (hasSearched) recalculateDependents({ destination: val });
  };

  const handleValueChange = (val: number) => {
    setValue(val);
    setValueAutoFilled(false);
  };

  const handleValueBlur = () => {
    if (hasSearched) recalculateDependents();
  };

  const handleCountryOfOriginChange = (val: string) => {
    setCountryOfOrigin(val);
    setCountryAutoFilled(false);
    if (hasSearched) recalculateDependents({ countryOfOrigin: val });
  };

  const isAnyLoading =
    classificationLoading ||
    descriptionLoading ||
    dutiesLoading ||
    documentsLoading ||
    greenlightLoading;

  return (
    <LearnProvider>
    <main>
      <Header learnToggle={<LearnToggle />} />

      {invoiceMode && (
        <InvoiceCheck
          onBack={() => setInvoiceMode(false)}
          result={invoiceResult}
          onResult={setInvoiceResult}
        />
      )}

      {!invoiceMode && walkthroughActive && (
        <GuidedWalkthrough
          onComplete={handleWalkthroughComplete}
          onSkip={handleWalkthroughSkip}
        />
      )}

      {!invoiceMode && !walkthroughActive && (
        <>
          <SearchHero
            query={searchQuery}
            onQueryChange={setSearchQuery}
            onSearch={handleSearch}
            mode={mode}
            onModeChange={setMode}
            inputRef={searchInputRef}
          />

          {/* Fixed-height slot. The gap from the search bar to the cards is
              always 80px whether or not anything is loading, so the page never
              jumps. -mt cancels the hero's bottom padding (py-20 / md:py-28)
              exactly; h-20 then supplies the 80px. */}
          {hasSearched && (
            <div className="-mt-20 md:-mt-28 h-20 flex items-center justify-center">
              <SearchProgress active={isAnyLoading} />
            </div>
          )}
        </>
      )}

      {!invoiceMode && hasSearched && walkthroughSummary && (
        <WalkthroughSummary
          description={walkthroughSummary.description}
          from={walkthroughSummary.from}
          to={walkthroughSummary.to}
          value={walkthroughSummary.value ?? 0}
          onEdit={handleEditSearch}
        />
      )}

      {!invoiceMode && hasSearched && invoiceLineNote && (
        <div className="max-w-2xl mx-auto px-4 sm:px-6">
          <div className="mt-2 flex items-start gap-3 rounded-md border border-surface-border bg-surface-secondary px-3 py-2 text-left animate-fade-in-up motion-reduce:animate-none">
            <p className="flex-1 text-xs text-text-secondary">
              <span className="font-medium text-text-primary">
                {invoiceLineNote.lineCount > 1
                  ? `Used line 1 of ${invoiceLineNote.lineCount}`
                  : "Used your invoice line item"}
              </span>{" "}
              —{" "}
              <span title={invoiceLineNote.description} className="line-clamp-1">
                {invoiceLineNote.description}
              </span>
            </p>
            <button
              type="button"
              onClick={() => setInvoiceLineNote(null)}
              className="text-xs text-text-link hover:underline"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {!invoiceMode && hasSearched && tweaks.layout === "stacked" && multiCommodity && (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-0 pb-8 animate-fade-in-up">
          <MultiCommodityPanel
            result={multiCommodity}
            view={tweaks.commodityView}
          />
        </div>
      )}

      {!invoiceMode && hasSearched && tweaks.layout === "stacked" && !multiCommodity && (
        <StackedView
          productDescription={productDescription}
          onProductChange={setProductDescription}
          onProductBlur={handleProductBlur}
          origin={origin}
          onOriginChange={handleOriginChange}
          destination={destination}
          onDestinationChange={handleDestinationChange}
          value={value}
          onValueChange={handleValueChange}
          onValueBlur={handleValueBlur}
          countryOfOrigin={countryOfOrigin}
          onCountryOfOriginChange={handleCountryOfOriginChange}
          classification={classification}
          classificationLoading={classificationLoading}
          duties={duties}
          dutiesLoading={dutiesLoading}
          documents={documents}
          documentsLoading={documentsLoading}
          valueAutoFilled={valueAutoFilled}
          countryAutoFilled={countryAutoFilled}
          provider={provider}
        />
      )}

      {!invoiceMode && hasSearched && tweaks.layout === "two-column" && multiCommodity && (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-0 pb-8 animate-fade-in-up">
          <MultiCommodityPanel
            result={multiCommodity}
            view={tweaks.commodityView}
          />
        </div>
      )}

      {!invoiceMode && hasSearched && tweaks.layout === "two-column" && !multiCommodity && (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-0 pb-8 animate-fade-in-up">
          <div className="flex flex-col lg:flex-row gap-6 lg:gap-8">
          <div className="w-full lg:w-1/2">
            <InputPanel
              productDescription={productDescription}
              onProductChange={handleProductChange}
              onProductBlur={handleProductBlur}
              origin={origin}
              onOriginChange={handleOriginChange}
              destination={destination}
              onDestinationChange={handleDestinationChange}
              value={value}
              onValueChange={handleValueChange}
              onValueBlur={handleValueBlur}
              countryOfOrigin={countryOfOrigin}
              onCountryOfOriginChange={handleCountryOfOriginChange}
              classification={classification}
              classificationLoading={classificationLoading}
              descriptionStrength={descriptionStrength}
              descriptionValidating={descriptionValidating}
              valueAutoFilled={valueAutoFilled}
              countryAutoFilled={countryAutoFilled}
            />
          </div>

          <div className="w-full lg:w-1/2">
            <ResultsPanel
              duties={duties}
              dutiesLoading={dutiesLoading}
              documents={documents}
              documentsLoading={documentsLoading}
              greenlight={greenlight}
              greenlightLoading={greenlightLoading}
              showGreenlight={tweaks.showGreenlight}
              provider={provider}
              descriptionStatus={
                descriptionStrength ? deriveStatus(descriptionStrength) : undefined
              }
            />
          </div>
          </div>
        </div>
      )}

      {!walkthroughActive && !invoiceMode && <ShipmentTicker />}

      <Footer />

      <VideoModal
        open={videoModalOpen}
        onClose={() => setVideoModalOpen(false)}
      />
    </main>
    </LearnProvider>
  );
}
