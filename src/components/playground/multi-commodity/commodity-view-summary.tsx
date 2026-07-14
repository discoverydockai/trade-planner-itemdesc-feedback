"use client";

import type {
  CommodityResult,
  CommodityDocument,
  ShipmentTotals,
} from "@/lib/types";
import { fmtMoney, fmtPct, rateTone } from "./commodity-math";
import {
  HSChip,
  RateBadge,
  ItemDot,
  ItemChip,
  Flag,
  Chevron,
  DocIcon,
  Req,
} from "./commodity-primitives";

const ROW_GRID =
  "grid-cols-[28px_minmax(0,1fr)_110px_90px_100px_110px_18px] gap-3";

interface ViewSummaryProps {
  items: CommodityResult[];
  totals: ShipmentTotals;
  documents: CommodityDocument[];
  vatRate: number;
  expanded: Set<number>;
  onToggle: (id: number) => void;
}

export function CommodityViewSummary({
  items,
  totals,
  documents,
  vatRate,
  expanded,
  onToggle,
}: ViewSummaryProps) {
  const count = items.length;

  return (
    <div>
      {/* HERO totals strip */}
      <div className="grid grid-cols-1 md:grid-cols-[1.4fr_1fr_1fr_1fr] overflow-hidden rounded-lg border border-surface-border bg-white mb-4">
        <div
          className="px-5 py-5 md:border-r border-b md:border-b-0 border-surface-border"
          style={{ background: "#F4EDFD" }}
        >
          <p
            className="text-[11px] font-semibold uppercase tracking-wider mb-1.5"
            style={{ color: "#4D148C" }}
          >
            Landed cost
          </p>
          <p
            className="tabular-nums leading-none"
            style={{
              fontSize: 32,
              fontWeight: 300,
              color: "#171B21",
              letterSpacing: "-0.4px",
            }}
          >
            {fmtMoney(totals.landed, totals.currency)}
          </p>
          <p className="mt-1.5 text-xs text-text-secondary">
            All {count} commodities, duties & VAT
          </p>
        </div>
        <SummaryCell
          label="Items value"
          value={fmtMoney(totals.itemsValue, totals.currency)}
          sub={`${count} commodit${count === 1 ? "y" : "ies"}`}
        />
        <SummaryCell
          label="Duties"
          value={fmtMoney(totals.duty, totals.currency)}
          sub={`Effective ${totals.effectiveRate.toFixed(1)}%`}
        />
        <SummaryCell
          label={`VAT ${vatRate}%`}
          value={fmtMoney(totals.vat, totals.currency)}
          sub={vatRate === 0 ? "No VAT on this lane" : "On value + duty"}
        />
      </div>

      {/* Commodity rows */}
      <SectionHead
        title="Commodities"
        trailing="Click a row for the per-item breakdown"
      />
      <div className="overflow-hidden rounded-lg border border-surface-border bg-white mb-6">
        <RowHeader />
        {items.map((it, i) => (
          <CommodityRow
            key={it.id}
            item={it}
            docs={documents.filter((d) => d.triggeredByIds.includes(it.id))}
            vatRate={vatRate}
            isOpen={expanded.has(it.id)}
            isLast={i === items.length - 1}
            onToggle={() => onToggle(it.id)}
          />
        ))}
      </div>

      {/* Documents */}
      {documents.length > 0 && (
        <>
          <SectionHead title="Required documents" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {documents.map((d) => (
              <DocCard key={d.key} doc={d} totalItems={count} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function SummaryCell({
  label,
  value,
  sub,
}: {
  label: string;
  value: string;
  sub: string;
}) {
  return (
    <div className="px-5 py-5 border-b md:border-b-0 md:border-r border-surface-border last:border-r-0 bg-white">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-text-secondary mb-1.5">
        {label}
      </p>
      <p
        className="tabular-nums"
        style={{
          fontSize: 20,
          fontWeight: 500,
          color: "#171B21",
          letterSpacing: "-0.2px",
        }}
      >
        {value}
      </p>
      <p className="mt-1 text-xs text-text-secondary">{sub}</p>
    </div>
  );
}

function SectionHead({
  title,
  trailing,
}: {
  title: string;
  trailing?: string;
}) {
  return (
    <div className="flex items-baseline justify-between mb-2.5 mt-1">
      <h3 className="text-base font-semibold text-text-primary">{title}</h3>
      {trailing && (
        <p className="text-xs text-text-secondary hidden md:block">{trailing}</p>
      )}
    </div>
  );
}

function RowHeader() {
  return (
    <div
      className={`hidden md:grid ${ROW_GRID} items-center px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-text-secondary border-b border-surface-border bg-gray-1`}
    >
      <span>#</span>
      <span>Item</span>
      <span className="text-right">HS code</span>
      <span className="text-right">Value</span>
      <span className="text-right">Duty rate</span>
      <span className="text-right">Item total</span>
      <span />
    </div>
  );
}

function CommodityRow({
  item,
  docs,
  vatRate,
  isOpen,
  isLast,
  onToggle,
}: {
  item: CommodityResult;
  docs: CommodityDocument[];
  vatRate: number;
  isOpen: boolean;
  isLast: boolean;
  onToggle: () => void;
}) {
  const tone = rateTone(item.dutyRate);
  return (
    <div
      className={
        isLast && !isOpen ? "" : "border-b border-surface-border-light"
      }
      style={{ borderColor: "#E8E8E8" }}
    >
      <button
        onClick={onToggle}
        className="w-full grid grid-cols-[28px_minmax(0,1fr)_110px_90px_100px_110px_18px] gap-3 items-center px-4 py-3.5 text-left bg-white hover:bg-gray-1/40 transition-colors"
      >
        <ItemDot n={item.id} />
        <div className="min-w-0">
          <p className="text-sm font-medium text-text-primary truncate">
            {item.description || "(no description)"}
          </p>
          <p className="text-xs text-text-secondary mt-0.5 flex items-center gap-1">
            {item.origin && (
              <>
                Origin <Flag code={item.origin} /> {item.origin} ·{" "}
              </>
            )}
            {item.dutiesLoading
              ? "Calculating…"
              : `Duty ${fmtMoney(item.duty, item.currency)}`}
          </p>
        </div>
        <div className="text-right">
          {item.classifyLoading ? (
            <span
              className="inline-block h-5 w-20 rounded animate-pulse"
              style={{ background: "#F4EDFD" }}
            />
          ) : (
            <HSChip code={item.hsCode} />
          )}
        </div>
        <div className="text-right tabular-nums text-sm">
          {fmtMoney(item.value, item.currency)}
        </div>
        <div className="text-right">
          <RateBadge rate={item.dutyRate} loading={item.dutiesLoading} />
        </div>
        <div className="text-right tabular-nums text-sm font-semibold text-text-primary">
          {item.dutiesLoading
            ? "—"
            : fmtMoney(item.itemTotal, item.currency)}
        </div>
        <span className="text-text-secondary flex items-center justify-center">
          <Chevron open={isOpen} />
        </span>
      </button>

      {isOpen && (
        <div
          className="px-4 md:pl-16 py-4 bg-white"
          style={{ borderTop: "1px dashed #D5DAE2" }}
        >
          <div className="grid grid-cols-1 md:grid-cols-[1.2fr_1fr] gap-6 md:gap-8">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-text-secondary mb-2">
                Per-item breakdown
              </p>
              <BreakdownRow
                label="Declared value"
                value={fmtMoney(item.value, item.currency)}
              />
              <BreakdownRow
                label={`Duty at ${fmtPct(item.dutyRate)}`}
                value={fmtMoney(item.duty, item.currency)}
                accent={tone.fg}
              />
              <BreakdownRow
                label={`VAT ${vatRate}% on (value + duty)`}
                value={fmtMoney(item.vat, item.currency)}
              />
              <BreakdownRow
                label="Item total"
                value={fmtMoney(item.itemTotal, item.currency)}
                strong
              />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-text-secondary mb-2">
                Documents this item triggers
              </p>
              {docs.length === 0 ? (
                <p className="text-xs text-text-secondary">
                  No item-specific documents.
                </p>
              ) : (
                <ul className="flex flex-col gap-1.5">
                  {docs.map((d) => (
                    <li
                      key={d.key}
                      className="flex items-center gap-2 text-sm text-text-primary"
                    >
                      <DocIcon size={14} />
                      <span>{d.name}</span>
                      {d.required && <Req />}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function BreakdownRow({
  label,
  value,
  accent,
  strong,
}: {
  label: string;
  value: string;
  accent?: string;
  strong?: boolean;
}) {
  return (
    <div
      className={`flex justify-between items-baseline py-1.5 text-sm ${
        strong ? "" : "border-b"
      }`}
      style={{ borderColor: "#E8E8E8" }}
    >
      <span
        className={
          strong ? "text-text-primary font-semibold" : "text-text-secondary"
        }
      >
        {label}
      </span>
      <span
        className="tabular-nums"
        style={{
          color: accent ?? "#171B21",
          fontWeight: strong ? 700 : 500,
        }}
      >
        {value}
      </span>
    </div>
  );
}

function DocCard({
  doc,
  totalItems,
}: {
  doc: CommodityDocument;
  totalItems: number;
}) {
  const isAll = doc.triggeredByIds.length === totalItems;
  return (
    <div className="rounded-lg border border-surface-border bg-white p-3.5 flex gap-3 items-start">
      <div
        className="w-8 h-8 rounded flex items-center justify-center flex-shrink-0"
        style={{ background: "#F4EDFD", color: "#4D148C" }}
      >
        <DocIcon size={16} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-text-primary">
          {doc.name}
          {doc.required && <Req />}
        </p>
        <p className="text-xs text-text-secondary mt-0.5 mb-2">{doc.short}</p>
        <div className="flex items-center gap-1.5 flex-wrap">
          {isAll ? (
            <span
              className="text-[11px] font-semibold rounded px-2 py-0.5"
              style={{ color: "#067647", background: "#EBFFEB" }}
            >
              All commodities
            </span>
          ) : (
            <>
              <span className="text-[11px] text-text-secondary">For item</span>
              {doc.triggeredByIds
                .slice()
                .sort((a, b) => a - b)
                .map((id) => (
                  <ItemChip key={id} n={id} />
                ))}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
