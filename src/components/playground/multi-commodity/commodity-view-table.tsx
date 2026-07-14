"use client";

import type {
  CommodityResult,
  CommodityDocument,
  ShipmentTotals,
} from "@/lib/types";
import { fmtMoney, fmtPct, rateTone } from "./commodity-math";
import {
  HSChip,
  ItemDot,
  ItemChip,
  Flag,
  DocIcon,
  Req,
  RateDot,
} from "./commodity-primitives";

interface ViewTableProps {
  items: CommodityResult[];
  totals: ShipmentTotals;
  documents: CommodityDocument[];
  vatRate: number;
}

export function CommodityViewTable({
  items,
  totals,
  documents,
  vatRate,
}: ViewTableProps) {
  const count = items.length;

  return (
    <div>
      {/* Thin summary bar */}
      <div className="flex flex-wrap items-stretch rounded-lg border border-surface-border bg-white px-1 py-3 mb-4">
        <SBStat
          label="Items value"
          value={fmtMoney(totals.itemsValue, totals.currency)}
        />
        <SBStat
          label="Duties"
          value={fmtMoney(totals.duty, totals.currency)}
          sub={`Effective ${totals.effectiveRate.toFixed(1)}%`}
        />
        <SBStat
          label={`VAT ${vatRate}%`}
          value={fmtMoney(totals.vat, totals.currency)}
        />
        <SBStat
          label="Landed cost"
          value={fmtMoney(totals.landed, totals.currency)}
          primary
        />
      </div>

      {/* Header strip */}
      <div className="flex items-baseline justify-between mb-2.5">
        <h3 className="text-base font-semibold text-text-primary">
          Per-commodity duties
        </h3>
        <p className="text-xs text-text-secondary">
          {count} row{count === 1 ? "" : "s"} · VAT calculated on value + duty per item
        </p>
      </div>

      <div className="rounded-lg border border-surface-border bg-white mb-6">
        <table className="w-full border-collapse text-sm tabular-nums table-fixed">
          <colgroup>
            <col style={{ width: 36 }} />
            <col />
            <col style={{ width: 96 }} />
            <col style={{ width: 36 }} />
            <col style={{ width: 80 }} />
            <col style={{ width: 70 }} />
            <col style={{ width: 80 }} />
            <col style={{ width: 90 }} />
          </colgroup>
          <thead>
            <tr
              className="border-b border-surface-border bg-gray-1 text-text-secondary"
              style={{ borderColor: "#D5DAE2" }}
            >
              <Th align="left">#</Th>
              <Th align="left">Item description</Th>
              <Th align="left">HS code</Th>
              <Th align="left">From</Th>
              <Th align="right">Value</Th>
              <Th align="right">Rate</Th>
              <Th align="right">Duty</Th>
              <Th align="right">Total</Th>
            </tr>
          </thead>
          <tbody>
            {items.map((it) => (
              <tr
                key={it.id}
                className="border-b"
                style={{ borderColor: "#E8E8E8", height: 48 }}
              >
                <Td>
                  <ItemDot n={it.id} size={20} />
                </Td>
                <Td>
                  <div
                    className="font-medium text-text-primary truncate"
                    title={it.description}
                  >
                    {it.description || "(no description)"}
                  </div>
                </Td>
                <Td>
                  {it.classifyLoading ? (
                    <span
                      className="inline-block h-5 w-16 rounded animate-pulse"
                      style={{ background: "#F4EDFD" }}
                    />
                  ) : (
                    <HSChip code={it.hsCode} />
                  )}
                </Td>
                <Td>
                  {it.origin ? (
                    <span title={it.origin}>
                      <Flag code={it.origin} />
                    </span>
                  ) : (
                    <span className="text-text-muted">—</span>
                  )}
                </Td>
                <Td align="right">{fmtMoney(it.value, it.currency)}</Td>
                <Td align="right">
                  {it.dutiesLoading ? (
                    <span
                      className="inline-block h-4 w-10 rounded animate-pulse"
                      style={{ background: "#EEF1F5" }}
                    />
                  ) : (
                    <span className="inline-flex items-center gap-1.5 justify-end">
                      <RateDot rate={it.dutyRate} />
                      <span
                        className="font-semibold tabular-nums"
                        style={{ color: rateTone(it.dutyRate).fg }}
                      >
                        {fmtPct(it.dutyRate)}
                      </span>
                    </span>
                  )}
                </Td>
                <Td align="right">
                  {it.dutiesLoading ? "—" : fmtMoney(it.duty, it.currency)}
                </Td>
                <Td align="right">
                  <span className="font-semibold text-text-primary">
                    {it.dutiesLoading
                      ? "—"
                      : fmtMoney(it.itemTotal, it.currency)}
                  </span>
                </Td>
              </tr>
            ))}
            {/* Totals row */}
            <tr
              className="bg-gray-1"
              style={{ borderTop: "2px solid #171B21" }}
            >
              <Td colSpan={4}>
                <span className="font-semibold text-text-primary text-sm">
                  Shipment totals
                </span>
              </Td>
              <Td align="right">
                <strong>{fmtMoney(totals.itemsValue, totals.currency)}</strong>
              </Td>
              <Td align="right">
                <span className="text-text-secondary text-xs">
                  {totals.effectiveRate.toFixed(1)}%
                </span>
              </Td>
              <Td align="right">
                <strong>{fmtMoney(totals.duty, totals.currency)}</strong>
              </Td>
              <Td align="right">
                <strong
                  className="tabular-nums"
                  style={{
                    color: "#4D148C",
                    fontSize: 15,
                    letterSpacing: "-0.2px",
                  }}
                >
                  {fmtMoney(totals.landed, totals.currency)}
                </strong>
                <div className="text-[10px] uppercase tracking-wider text-text-secondary font-semibold mt-0.5">
                  Landed cost
                </div>
              </Td>
            </tr>
            {vatRate > 0 && (
              <tr>
                <Td colSpan={8}>
                  <p className="text-[11px] text-text-secondary">
                    Includes VAT of {fmtMoney(totals.vat, totals.currency)} at {vatRate}% (on value + duty).
                  </p>
                </Td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Documents table */}
      {documents.length > 0 && (
        <>
          <h3 className="text-base font-semibold text-text-primary mb-2.5">
            Required documents
          </h3>
          <div className="overflow-hidden rounded-lg border border-surface-border bg-white">
            {documents.map((d, i) => (
              <DocTableRow
                key={d.key}
                doc={d}
                totalItems={count}
                isLast={i === documents.length - 1}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function SBStat({
  label,
  value,
  sub,
  primary = false,
}: {
  label: string;
  value: string;
  sub?: string;
  primary?: boolean;
}) {
  return (
    <div
      className="flex-1 min-w-[140px] px-5 border-r border-surface-border-light flex flex-col justify-center last:border-r-0"
      style={{ borderColor: "#E8E8E8" }}
    >
      <p className="text-[11px] font-semibold uppercase tracking-wider text-text-secondary">
        {label}
      </p>
      <p
        className="tabular-nums mt-0.5"
        style={{
          fontSize: primary ? 20 : 16,
          fontWeight: primary ? 600 : 500,
          color: primary ? "#4D148C" : "#171B21",
          letterSpacing: primary ? "-0.2px" : 0,
        }}
      >
        {value}
      </p>
      {sub && <p className="text-[11px] text-text-secondary mt-0.5">{sub}</p>}
    </div>
  );
}

function Th({
  children,
  align = "left",
}: {
  children: React.ReactNode;
  align?: "left" | "right";
}) {
  return (
    <th
      style={{ textAlign: align }}
      className="px-2.5 py-2.5 text-[11px] font-semibold uppercase tracking-wider whitespace-nowrap"
    >
      {children}
    </th>
  );
}

function Td({
  children,
  align = "left",
  colSpan,
}: {
  children: React.ReactNode;
  align?: "left" | "right";
  colSpan?: number;
}) {
  return (
    <td
      colSpan={colSpan}
      style={{ textAlign: align }}
      className="px-2.5 py-2.5 align-middle"
    >
      {children}
    </td>
  );
}

function DocTableRow({
  doc,
  totalItems,
  isLast,
}: {
  doc: CommodityDocument;
  totalItems: number;
  isLast: boolean;
}) {
  const isAll = doc.triggeredByIds.length === totalItems;
  return (
    <div
      className={`grid grid-cols-[28px_minmax(0,1.4fr)_minmax(120px,1fr)_auto] gap-4 px-4 py-3.5 items-center ${
        isLast ? "" : "border-b"
      }`}
      style={{ borderColor: "#E8E8E8" }}
    >
      <span style={{ color: "#4D148C" }}>
        <DocIcon size={18} />
      </span>
      <div className="min-w-0">
        <p className="text-sm font-semibold text-text-primary">
          {doc.name}
          {doc.required && <Req />}
        </p>
        <p className="text-xs text-text-secondary mt-0.5">{doc.short}</p>
      </div>
      <div className="flex flex-wrap gap-1 items-center">
        {isAll ? (
          <span
            className="text-xs font-semibold rounded px-2 py-0.5"
            style={{ color: "#067647", background: "#EBFFEB" }}
          >
            All commodities
          </span>
        ) : (
          <>
            <span className="text-[11px] text-text-secondary mr-0.5">For item</span>
            {doc.triggeredByIds
              .slice()
              .sort((a, b) => a - b)
              .map((id) => (
                <ItemChip key={id} n={id} />
              ))}
          </>
        )}
      </div>
      <div className="text-right">
        <button className="text-sm text-text-link underline hover:no-underline whitespace-nowrap">
          View requirements
        </button>
      </div>
    </div>
  );
}
