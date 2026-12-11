import React from "react";
import { ChevronRight } from "lucide-react";
import { StatusTag } from "./primitives";
import { stateOf, type StateDomain } from "../../utils/labels";

/* ---------- Page header ---------- */

export function PageHeader({ title, actions }: { title: string; actions?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-[20px] font-semibold tracking-[-0.015em] text-ink">{title}</h1>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

/* ---------- Section (bordered surface with header row) ---------- */

export function Section({
  title,
  count,
  action,
  children,
  className = "",
  flush = true,
}: {
  title: string;
  count?: number;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  flush?: boolean;
}) {
  return (
    <section className={`overflow-hidden rounded-lg border border-line bg-surface ${className}`}>
      <header className="flex h-11 items-center justify-between gap-3 border-b border-line px-4">
        <div className="flex items-center gap-2">
          <h2 className="text-[13px] font-semibold text-ink">{title}</h2>
          {count !== undefined && <span className="font-mono text-[12px] text-faint">{count}</span>}
        </div>
        {action}
      </header>
      <div className={flush ? "" : "p-4"}>{children}</div>
    </section>
  );
}

/** Legacy header used by older pages; kept for compatibility. */
export function SectionHeader({ title, count, action }: { title: string; count?: number; action?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-2">
        <h2 className="text-[13px] font-semibold text-ink">{title}</h2>
        {count !== undefined && <span className="font-mono text-[12px] text-faint">{count}</span>}
      </div>
      {action}
    </div>
  );
}

export function LinkAction({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-0.5 text-[12px] font-medium text-muted transition-colors hover:text-ink"
    >
      {children}
      <ChevronRight className="h-3.5 w-3.5" />
    </button>
  );
}

/* ---------- KPI strip ---------- */

export interface MetricItem {
  label: string;
  value: string;
  delta?: string;
  deltaTone?: "up" | "down" | "neutral";
  subtext?: string;
  onClick?: () => void;
}

export function MetricStrip({
  items,
  columns = 4,
  size = "md",
  bare = false,
}: {
  items: MetricItem[];
  columns?: 3 | 4 | 5;
  size?: "md" | "sm";
  bare?: boolean;
}) {
  const gridCols =
    columns === 5 ? "grid-cols-2 lg:grid-cols-5" : columns === 3 ? "grid-cols-1 sm:grid-cols-3" : "grid-cols-2 lg:grid-cols-4";

  return (
    <div
      className={`grid ${gridCols} bg-line gap-px ${
        bare ? "" : "overflow-hidden rounded-lg border border-line"
      }`}
    >
      {items.map((item) => {
        const Tag = item.onClick ? "button" : "div";
        const deltaColor =
          item.deltaTone === "up" ? "text-ok" : item.deltaTone === "down" ? "text-danger" : "text-muted";
        return (
          <Tag
            key={item.label}
            {...(item.onClick ? { type: "button" as const, onClick: item.onClick } : {})}
            className={`group bg-surface text-left ${size === "md" ? "px-4 py-3.5" : "px-4 py-3"} ${
              item.onClick ? "transition-colors hover:bg-hover" : ""
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] text-muted">{item.label}</span>
              {item.onClick && (
                <ChevronRight className="h-3.5 w-3.5 text-faint opacity-0 transition-opacity group-hover:opacity-100" />
              )}
            </div>
            <div
              className={`mt-1 font-semibold tracking-[-0.02em] text-ink tnum ${
                size === "md" ? "text-[22px] leading-7" : "text-[16px] leading-6"
              }`}
            >
              {item.value}
            </div>
            {(item.delta || item.subtext) && (
              <div className="mt-1 flex items-center gap-1.5 text-[12px]">
                {item.delta && <span className={`font-mono font-medium ${deltaColor}`}>{item.delta}</span>}
                {item.subtext && <span className="truncate text-faint">{item.subtext}</span>}
              </div>
            )}
          </Tag>
        );
      })}
    </div>
  );
}

/* ---------- Segmented control ---------- */

export function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: Array<{ value: T; label: string }>;
  onChange: (v: T) => void;
}) {
  return (
    <div className="inline-flex h-8 items-center rounded-md border border-line-strong bg-surface p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={`h-full rounded-[5px] px-2.5 text-[12px] font-medium transition-colors ${
            value === o.value ? "bg-ink text-white" : "text-muted hover:text-ink"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/* ---------- State badge ---------- */

export function StateBadge({ domain, value }: { domain: StateDomain; value?: string }) {
  const s = stateOf(domain, value);
  return <StatusTag tone={s.tone}>{s.label}</StatusTag>;
}

/* ---------- Table wrapper / states ---------- */

export function TableWrap({ children }: { children: React.ReactNode }) {
  return <div className="overflow-x-auto">{children}</div>;
}

export function EmptyState({ message, action }: { message: string; action?: React.ReactNode }) {
  return (
    <div className="space-y-2.5 px-4 py-12 text-center">
      <p className="text-[13px] text-muted">{message}</p>
      {action}
    </div>
  );
}

export function LoadingRows({ rows = 4 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Memuat" className="divide-y divide-line">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex h-11 items-center gap-4 px-4">
          <div className="h-2.5 w-24 animate-pulse rounded bg-subtle" />
          <div className="h-2.5 flex-1 animate-pulse rounded bg-subtle" />
          <div className="h-2.5 w-16 animate-pulse rounded bg-subtle" />
        </div>
      ))}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div
      role="alert"
      className="flex items-center justify-between gap-3 rounded-lg border border-[#f3c9c6] bg-[#fdf5f4] px-4 py-2.5 text-[13px] text-danger"
    >
      <span>{message}</span>
      {onRetry && (
        <button type="button" onClick={onRetry} className="font-medium underline-offset-2 hover:underline">
          Coba lagi
        </button>
      )}
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Konfirmasi",
  destructive = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;
  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-ink/30 p-4">
      <div className="w-full max-w-sm rounded-lg border border-line bg-surface shadow-[0_16px_48px_rgba(12,12,16,0.18)]">
        <div className="space-y-1.5 p-5">
          <h3 className="text-[14px] font-semibold text-ink">{title}</h3>
          <p className="text-[13px] leading-relaxed text-muted">{message}</p>
        </div>
        <div className="flex justify-end gap-2 border-t border-line px-5 py-3">
          <button
            type="button"
            onClick={onCancel}
            className="h-8 rounded-md border border-line-strong bg-surface px-3 text-[13px] font-medium text-ink-2 hover:bg-subtle"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`h-8 rounded-md px-3 text-[13px] font-medium text-white ${
              destructive ? "bg-danger hover:bg-[#a82621]" : "bg-ink hover:bg-[#26262d]"
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
