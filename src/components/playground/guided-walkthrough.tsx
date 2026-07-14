"use client";

import * as React from "react";
import { ArrowRight, ArrowLeft } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { GlossaryTerm } from "@/components/learn/glossary-term";
import { countries } from "@/lib/countries";
import { useLearn } from "@/lib/learn-context";
import { inferOriginCountryName } from "@/lib/locale";

export interface WalkthroughAnswers {
  description: string;
  from: string;
  to: string;
  value: number | null;
}

interface GuidedWalkthroughProps {
  /** Fill the search inputs and run the search. */
  onComplete: (answers: WalkthroughAnswers) => void;
  /** Close the walkthrough and pre-fill whatever has been answered. */
  onSkip: (answers: WalkthroughAnswers) => void;
}

type StepId = "description" | "route" | "value";
const STEPS: StepId[] = ["description", "route", "value"];

const QUESTION_TEXT: Record<StepId, string> = {
  description: "What are you shipping?",
  route: "Where are you shipping from and to?",
  value: "Roughly what's it worth?",
};

interface Example {
  short: string;
  long: string;
}
const DESCRIPTION_EXAMPLES: Example[] = [
  { short: "a t-shirt", long: "Cotton t-shirt, 180gsm, screen-printed graphic" },
  {
    short: "a laptop",
    long: "14-inch laptop, 16GB RAM, 512GB SSD",
  },
  {
    short: "a bottle of wine",
    long: "Red wine, Bordeaux AOC, 750ml glass bottles, 13.5% ABV",
  },
  {
    short: "a piece of art",
    long: "Framed oil painting on canvas, 60x80cm, original artwork",
  },
];

/**
 * Full-width Typeform-style walkthrough. One question at a time, large light-weight
 * typography, no card chrome. Forward via Next/Enter; backward via the Back link.
 * Educational tooltips and a Learn drawer entry point are embedded in each step's
 * helper text.
 */
export function GuidedWalkthrough({ onComplete, onSkip }: GuidedWalkthroughProps) {
  const [answers, setAnswers] = React.useState<WalkthroughAnswers>(() => ({
    description: "",
    from: inferOriginCountryName() ?? "United States",
    to: "",
    value: null,
  }));
  const [activeStep, setActiveStep] = React.useState<StepId>("description");
  const [completing, setCompleting] = React.useState(false);

  const { openLearn } = useLearn();

  const answersRef = React.useRef(answers);
  answersRef.current = answers;

  const inputRef = React.useRef<HTMLElement | null>(null);
  const descriptionInputRef = React.useRef<HTMLInputElement | null>(null);

  const set = <K extends keyof WalkthroughAnswers>(
    key: K,
    value: WalkthroughAnswers[K]
  ) => setAnswers((a) => ({ ...a, [key]: value }));

  // Per-step validation. Returns null when the answer is valid, or a short
  // user-facing message explaining what's missing.
  const validate = (step: StepId, a: WalkthroughAnswers): string | null => {
    switch (step) {
      case "description":
        return a.description.trim() === ""
          ? "Please describe what you're shipping."
          : null;
      case "route":
        if (!a.from) return "Please choose where you're shipping from.";
        if (!a.to) return "Please choose where you're shipping to.";
        return null;
      case "value":
        return a.value === null || a.value <= 0
          ? "Please enter a rough value."
          : null;
    }
  };

  const [validationError, setValidationError] = React.useState<string | null>(
    null
  );
  const activeIdx = STEPS.indexOf(activeStep);
  const isFinalStep = activeIdx === STEPS.length - 1;

  // Clear the validation message when the user moves to a different step,
  // and dismiss it as soon as the current answer becomes valid.
  React.useEffect(() => {
    setValidationError(null);
  }, [activeStep]);
  React.useEffect(() => {
    if (validationError && validate(activeStep, answers) === null) {
      setValidationError(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answers]);

  // Focus the active step's primary control on activation.
  React.useEffect(() => {
    if (completing) return;
    inputRef.current?.focus();
  }, [activeStep, completing]);

  // Esc exits back to the landing page (like the top-left Back button).
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !completing) onSkip(answersRef.current);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onSkip, completing]);

  const advance = () => {
    const err = validate(activeStep, answers);
    if (err) {
      setValidationError(err);
      inputRef.current?.focus();
      return;
    }
    setValidationError(null);
    if (isFinalStep) {
      setCompleting(true);
      onComplete(answersRef.current);
    } else {
      setActiveStep(STEPS[activeIdx + 1]);
    }
  };

  const goBack = () => {
    if (activeIdx === 0) return;
    setActiveStep(STEPS[activeIdx - 1]);
  };

  const onEnter: React.KeyboardEventHandler = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      advance();
    }
  };

  return (
    <section className="w-full py-12 md:py-20">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        {/* Back — exits the walkthrough back to the landing page. Aligned to
            the left edge of the centred content column so it sits flush with
            the question text rather than the viewport. */}
        {!completing && (
          <button
            type="button"
            onClick={() => onSkip(answersRef.current)}
            className="mb-8 inline-flex items-center gap-1 text-sm font-medium text-text-link transition-colors hover:text-[#005f8f] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back
          </button>
        )}

        {!completing && (
          <div
            key={activeStep}
            className="animate-fade-in-up motion-reduce:animate-none"
          >
            <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
              {activeIdx + 1} of {STEPS.length}
            </p>
            <h2
              aria-live="polite"
              className="mt-3 text-4xl font-light leading-tight text-text-primary md:text-5xl"
            >
              {QUESTION_TEXT[activeStep]}
            </h2>

            {/* Step body */}
            {activeStep === "description" && (
              <div className="mt-6">
                <p className="text-base text-text-secondary md:text-lg">
                  Describe your item in everyday language. The more detail, the
                  better we can classify it.
                </p>
                <button
                  type="button"
                  onClick={() => openLearn("hs-code")}
                  className="mt-1 inline-flex text-sm text-text-link transition-colors hover:text-[#005f8f] hover:underline"
                >
                  Learn how products are classified
                </button>

                <Input
                  ref={(el) => {
                    inputRef.current = el;
                    descriptionInputRef.current = el;
                  }}
                  value={answers.description}
                  onChange={(e) => set("description", e.target.value)}
                  onKeyDown={onEnter}
                  placeholder="e.g. a cotton t-shirt"
                  className="mt-6 text-lg"
                />

                <div className="mt-3 flex flex-wrap gap-2">
                  {DESCRIPTION_EXAMPLES.map((ex) => (
                    <button
                      key={ex.short}
                      type="button"
                      onClick={() => {
                        set("description", ex.long);
                        descriptionInputRef.current?.focus();
                      }}
                      className="inline-flex items-center rounded-full border border-surface-border bg-white px-3 py-1 text-sm text-text-secondary transition-colors hover:border-fedex-purple hover:text-fedex-purple"
                    >
                      {ex.short}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {activeStep === "route" && (
              <div className="mt-6">
                <p className="text-base text-text-secondary md:text-lg">
                  Different countries set different{" "}
                  <GlossaryTerm id="duty-rate">duty rates</GlossaryTerm> and rules,
                  so this affects your costs and{" "}
                  <GlossaryTerm id="commercial-invoice">paperwork</GlossaryTerm>.
                </p>

                <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-text-primary">
                      Shipped from
                    </label>
                    <Select
                      value={answers.from}
                      onValueChange={(v) => set("from", v)}
                    >
                      <SelectTrigger
                        ref={(el) => {
                          inputRef.current = el;
                        }}
                      >
                        <SelectValue placeholder="Select country" />
                      </SelectTrigger>
                      <SelectContent>
                        {countries.map((c) => (
                          <SelectItem key={c.code} value={c.name}>
                            {c.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-text-primary">
                      Ship to
                    </label>
                    <Select value={answers.to} onValueChange={(v) => set("to", v)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select country" />
                      </SelectTrigger>
                      <SelectContent>
                        {countries.map((c) => (
                          <SelectItem key={c.code} value={c.name}>
                            {c.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
            )}

            {activeStep === "value" && (
              <div className="mt-6">
                <p className="text-base text-text-secondary md:text-lg">
                  This drives the{" "}
                  <GlossaryTerm id="duty-rate">duty</GlossaryTerm> customs charges
                  and what&apos;s on your{" "}
                  <GlossaryTerm id="commercial-invoice">
                    commercial invoice
                  </GlossaryTerm>
                  .
                </p>

                <div className="relative mt-6">
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-lg text-text-muted"
                  >
                    $
                  </span>
                  <Input
                    ref={(el) => {
                      inputRef.current = el;
                    }}
                    type="number"
                    inputMode="decimal"
                    value={answers.value ?? ""}
                    onChange={(e) => {
                      const raw = e.target.value;
                      set("value", raw === "" ? null : Number(raw));
                    }}
                    onKeyDown={onEnter}
                    placeholder="0"
                    className="pl-8 text-lg"
                  />
                </div>
                <p className="mt-2 text-sm text-text-muted">
                  A rough estimate is fine.
                </p>
              </div>
            )}

            {/* Validation message — shown when the user tries to advance an
                empty step. Cleared automatically once the answer becomes valid
                or the user moves to a different step. */}
            {validationError && (
              <p
                role="alert"
                aria-live="polite"
                className="mt-4 text-sm text-confidence-weak animate-fade-in-up motion-reduce:animate-none"
              >
                {validationError}
              </p>
            )}

            {/* Controls */}
            <div className="mt-10 flex items-center justify-between">
              {activeIdx > 0 ? (
                <button
                  type="button"
                  onClick={goBack}
                  className="inline-flex items-center gap-1 text-sm text-text-secondary transition-colors hover:text-text-primary"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  Previous
                </button>
              ) : (
                <span />
              )}
              <Button onClick={advance}>
                {isFinalStep ? "Finish" : "Next"}
                <ArrowRight className="ml-1 h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </div>
        )}

        {completing && (
          <div className="py-10 text-center animate-fade-in-up motion-reduce:animate-none">
            <p className="text-lg text-text-secondary">
              Putting your results together…
            </p>
            <p className="sr-only" role="status" aria-live="polite">
              Searching with your answers
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
