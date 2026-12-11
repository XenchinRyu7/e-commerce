import type { Order } from "../../domain/types";

const STEPS: Array<{ key: Order["status"]; label: string }> = [
  { key: "PENDING_PAYMENT", label: "Bayar" },
  { key: "PROCESSING", label: "Diproses" },
  { key: "SHIPPED", label: "Dikirim" },
  { key: "DELIVERED", label: "Tiba" },
  { key: "COMPLETED", label: "Selesai" },
];

export function OrderTimeline({ status }: { status: Order["status"] }) {
  if (status === "CANCELLED" || status === "DISPUTED") {
    return (
      <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#B91C1C]">
        <span className="h-2 w-2 rounded-full bg-[#DC2626]" />
        <span>{status === "CANCELLED" ? "Pesanan Dibatalkan" : "Dalam Resolusi Komplain"}</span>
      </div>
    );
  }

  const currentIdx = Math.max(0, STEPS.findIndex((s) => s.key === status));

  return (
    <ol className="grid grid-cols-5 gap-1 pt-2">
      {STEPS.map((step, idx) => {
        const done = idx <= currentIdx;
        return (
          <li key={step.key} className="space-y-1">
            <div className={`h-1 rounded-full ${done ? "bg-[#00AA5B]" : "bg-[#E5E7EB]"}`} />
            <div className={`text-[10px] font-semibold truncate ${done ? "text-[#008A48]" : "text-[#9CA3AF]"}`}>
              {step.label}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
