import React from "react";

export interface MetricItem {
  label: string;
  value: string;
  delta?: string;
  deltaTone?: "up" | "down" | "neutral";
  subtext?: string;
  onClick?: () => void;
}

/**
 * Flat, hairline-divided KPI strip for operational dashboards.
 * Replaces floating rounded metric cards with structured typographic hierarchy.
 */
export function MetricStrip({ items, columns = 4 }: { items: MetricItem[]; columns?: 3 | 4 | 5 }) {
  const gridCols =
    columns === 5
      ? "grid-cols-2 sm:grid-cols-3 lg:grid-cols-5"
      : columns === 3
      ? "grid-cols-1 sm:grid-cols-3"
      : "grid-cols-2 lg:grid-cols-4";

  return (
    <div className={`grid ${gridCols} border-y border-[#E4E7EC] bg-white divide-y sm:divide-y-0 sm:divide-x divide-[#E4E7EC]`}>
      {items.map((item) => {
        const Tag = item.onClick ? "button" : "div";
        const deltaColor =
          item.deltaTone === "up"
            ? "text-[#067647]"
            : item.deltaTone === "down"
            ? "text-[#B42318]"
            : "text-[#667085]";

        return (
          <Tag
            key={item.label}
            {...(item.onClick ? { type: "button", onClick: item.onClick } : {})}
            className={`px-4 py-3.5 text-left transition-colors ${
              item.onClick ? "hover:bg-[#F9FAFB] cursor-pointer" : ""
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium uppercase tracking-wider text-[#667085]">
                {item.label}
              </span>
              {item.delta && (
                <span className={`font-mono text-[11px] font-semibold ${deltaColor}`}>{item.delta}</span>
              )}
            </div>
            <div className="mt-1 font-mono text-xl font-bold tabular-nums tracking-tight text-[#101828]">
              {item.value}
            </div>
            {item.subtext && (
              <div className="mt-0.5 text-[11px] text-[#667085] truncate">{item.subtext}</div>
            )}
          </Tag>
        );
      })}
    </div>
  );
}

export function SectionHeader({
  title,
  count,
  action,
}: {
  title: string;
  count?: number;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E7EC] pb-2.5">
      <div className="flex items-center gap-2">
        <h2 className="text-xs font-bold uppercase tracking-wider text-[#344054]">{title}</h2>
        {count !== undefined && (
          <span className="rounded bg-[#F2F4F7] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[#475467]">
            {count}
          </span>
        )}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ message, action }: { message: string; action?: React.ReactNode }) {
  return (
    <div className="py-10 text-center space-y-2.5 bg-white border-b border-[#E4E7EC]">
      <p className="text-xs text-[#667085]">{message}</p>
      {action}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex items-center justify-between gap-3 border border-[#FDA29B] bg-[#FEF3F2] px-4 py-3 text-xs text-[#B42318]">
      <span className="font-medium">{message}</span>
      {onRetry && (
        <button type="button" onClick={onRetry} className="font-semibold underline">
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
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-[#101828]/40 p-4">
      <div className="w-full max-w-sm border border-[#E4E7EC] bg-white p-5 shadow-xl space-y-4">
        <div className="space-y-1">
          <h3 className="text-sm font-bold text-[#101828]">{title}</h3>
          <p className="text-xs leading-relaxed text-[#475467]">{message}</p>
        </div>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="h-8 rounded border border-[#D0D5DD] bg-white px-3 text-xs font-medium text-[#344054] hover:bg-[#F9FAFB]"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`h-8 rounded px-3 text-xs font-semibold text-white ${
              destructive ? "bg-[#D92D20] hover:bg-[#B42318]" : "bg-[#101828] hover:bg-[#1D2939]"
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
