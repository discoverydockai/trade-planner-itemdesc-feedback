"use client";

import type { InvoiceExtracted as ExtractedT } from "@/lib/types";

interface InvoiceExtractedProps {
  extracted: ExtractedT;
}

function Field({ label, value }: { label: string; value?: string | number | boolean }) {
  const display =
    value === undefined || value === null || value === ""
      ? "—"
      : typeof value === "boolean"
      ? value
        ? "Yes"
        : "No"
      : String(value);
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-text-secondary">{label}</dt>
      <dd className="mt-0.5 text-sm text-text-primary">{display}</dd>
    </div>
  );
}

function formatAddress(a: { name?: string; address?: string; country?: string }): string {
  const parts = [a.name, a.address, a.country].filter(Boolean);
  return parts.length ? parts.join(", ") : "—";
}

export function InvoiceExtracted({ extracted }: InvoiceExtractedProps) {
  const items = extracted.lineItems ?? [];
  const total =
    typeof extracted.totalDeclaredValue === "number"
      ? `${extracted.totalDeclaredValue.toLocaleString()} ${extracted.totalCurrency ?? ""}`.trim()
      : undefined;

  return (
    <section
      aria-labelledby="invoice-extracted-heading"
      className="border border-surface-border bg-white p-6"
    >
      <h2
        id="invoice-extracted-heading"
        className="text-sm font-medium uppercase tracking-wide text-text-secondary"
      >
        What we read from the invoice
      </h2>
      <p className="mt-1 text-xs text-text-secondary">
        If anything below looks wrong, the extraction may have misread the file.
      </p>

      <dl className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field label="Shipper" value={formatAddress(extracted.shipper ?? {})} />
        <Field label="Recipient" value={formatAddress(extracted.recipient ?? {})} />
        <Field label="Invoice number" value={extracted.invoiceNumber} />
        <Field label="Invoice date" value={extracted.invoiceDate} />
        <Field label="Reason for export" value={extracted.reasonForExport} />
        <Field label="Incoterms" value={extracted.incoterms} />
        <Field label="Total declared value" value={total} />
        <Field label="Shipper signature" value={extracted.shipperSignaturePresent} />
      </dl>

      <h3 className="mt-6 text-base font-semibold text-text-primary">
        Line items ({items.length})
      </h3>
      {items.length === 0 ? (
        <p className="mt-2 text-sm text-text-secondary">No line items detected.</p>
      ) : (
        <>
          {/* Desktop table */}
          <div className="mt-3 hidden md:block overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-xs uppercase tracking-wide text-text-secondary">
                <tr className="border-b border-surface-border">
                  <th className="py-2 pr-3 text-left font-medium">Description</th>
                  <th className="py-2 pr-3 text-right font-medium">Qty</th>
                  <th className="py-2 pr-3 text-right font-medium">Unit value</th>
                  <th className="py-2 pr-3 text-left font-medium">Origin</th>
                  <th className="py-2 text-left font-medium">HS code</th>
                </tr>
              </thead>
              <tbody>
                {items.map((it, i) => (
                  <tr key={i} className="border-b border-surface-border/60 last:border-0">
                    <td className="py-2 pr-3 text-text-primary">{it.description ?? "—"}</td>
                    <td className="py-2 pr-3 text-right text-text-primary">
                      {it.quantity ?? "—"}
                    </td>
                    <td className="py-2 pr-3 text-right text-text-primary">
                      {typeof it.unitValue === "number"
                        ? `${it.unitValue.toLocaleString()} ${it.currency ?? ""}`.trim()
                        : "—"}
                    </td>
                    <td className="py-2 pr-3 text-text-primary">
                      {it.countryOfOrigin ?? "—"}
                    </td>
                    <td className="py-2 text-text-primary">{it.hsCode ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile stacked */}
          <ul className="mt-3 space-y-3 md:hidden">
            {items.map((it, i) => (
              <li key={i} className="border border-surface-border p-3">
                <p className="text-sm font-medium text-text-primary">
                  {it.description ?? "—"}
                </p>
                <dl className="mt-2 grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <dt className="text-text-secondary">Qty</dt>
                    <dd className="text-text-primary">{it.quantity ?? "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-text-secondary">Unit value</dt>
                    <dd className="text-text-primary">
                      {typeof it.unitValue === "number"
                        ? `${it.unitValue.toLocaleString()} ${it.currency ?? ""}`.trim()
                        : "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-text-secondary">Origin</dt>
                    <dd className="text-text-primary">{it.countryOfOrigin ?? "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-text-secondary">HS code</dt>
                    <dd className="text-text-primary">{it.hsCode ?? "—"}</dd>
                  </div>
                </dl>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
