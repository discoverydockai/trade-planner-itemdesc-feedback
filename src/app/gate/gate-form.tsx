"use client";

import { useRef, useState } from "react";

export function GateForm() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [key, setKey] = useState("");
  const [error, setError] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(false);
    try {
      const res = await fetch("/api/gate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key }),
      });
      if (res.ok) {
        // The gate is served via a rewrite, so the address bar still holds
        // the originally requested URL — reloading lands there with the
        // cookie now set.
        window.location.reload();
        return;
      }
    } catch {
      // fall through to the generic error
    }
    setError(true);
    setSubmitting(false);
    inputRef.current?.focus();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3" noValidate>
      <label htmlFor="gate-password" className="sr-only">
        Password
      </label>
      <input
        ref={inputRef}
        id="gate-password"
        name="password"
        type="password"
        value={key}
        onChange={(event) => setKey(event.target.value)}
        placeholder="Password"
        autoComplete="off"
        autoFocus
        className="h-12 w-full rounded-md border border-neutral-300 bg-white px-4 text-base text-neutral-900 outline-none focus:border-neutral-500"
      />
      {error && (
        <p role="alert" className="text-sm text-red-600">
          Incorrect password.
        </p>
      )}
      <button
        type="submit"
        disabled={submitting || key.length === 0}
        className="h-12 w-full rounded-md bg-neutral-900 text-base font-medium text-white transition-opacity disabled:opacity-50"
      >
        {submitting ? "Checking…" : "Continue"}
      </button>
    </form>
  );
}
