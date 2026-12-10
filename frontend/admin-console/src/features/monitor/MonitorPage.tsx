import type { Order, Payment, ServiceHealth } from "../../domain/types";
import { formatIDR, formatTimestamp } from "../../utils/format";
import { Button, Panel, StatusTag } from "../../components/ui/primitives";

interface MonitorPageProps {
  health: ServiceHealth[];
  orders: Order[];
  payments: Payment[];
  loading: boolean;
  onRefresh: () => void;
}

const ORDER_STATES = [
  "PENDING_PAYMENT",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "COMPLETED",
  "DISPUTED",
  "CANCELLED",
];

export function MonitorPage({ health, orders, payments, loading, onRefresh }: MonitorPageProps) {
  const upCount = health.filter((s) => s.status === "UP").length;
  const avgLatency =
    health.length > 0 ? Math.round(health.reduce((sum, s) => sum + s.latency_ms, 0) / health.length) : 0;
  const heldEscrow = payments
    .filter((p) => p.escrow_status === "HELD_IN_ESCROW")
    .reduce((sum, p) => sum + p.amount_idr, 0);

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold tracking-tight text-slate-950">Dashboard Monitor Layanan & Transaksi</h1>
          <p className="text-xs text-slate-600">
            Probe kesehatan langsung dari GET /internal/v1/system/health ke seluruh microservice DMZ dan Internal.
          </p>
        </div>
        <Button variant="outline" compact onClick={onRefresh} disabled={loading}>
          {loading ? "Memeriksa..." : "Jalankan Health Probe"}
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Panel className="p-4">
          <div className="text-xs font-medium text-slate-600">Layanan Online</div>
          <div className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-slate-950">
            {upCount} / {health.length}
          </div>
          <div className="mt-1 text-[11px] text-slate-600">Microservices & Gateways</div>
        </Panel>
        <Panel className="p-4">
          <div className="text-xs font-medium text-slate-600">Rata-rata Latensi Probe</div>
          <div className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-slate-950">{avgLatency} ms</div>
          <div className="mt-1 text-[11px] text-slate-600">Internal cluster hop</div>
        </Panel>
        <Panel className="p-4">
          <div className="text-xs font-medium text-slate-600">Total Escrow Aktif</div>
          <div className="mt-1.5 font-mono text-xl font-bold tabular-nums text-slate-950">
            {formatIDR(heldEscrow)}
          </div>
          <div className="mt-1 text-[11px] text-slate-600">{payments.length} invoice pembayaran</div>
        </Panel>
      </div>

      <Panel className="overflow-hidden">
        <div className="border-b border-slate-200 px-4 py-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">Status & Latensi Microservices</h2>
        </div>
        {health.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-600">Menunggu hasil health probe...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] text-slate-600">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Service</th>
                  <th className="px-4 py-2.5 font-semibold">Zona</th>
                  <th className="px-4 py-2.5 font-semibold">Status</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Latensi</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Diperiksa</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {health.map((svc) => (
                  <tr key={svc.name}>
                    <td className="px-4 py-2.5 font-mono font-medium text-slate-950">{svc.name}</td>
                    <td className="px-4 py-2.5">
                      <StatusTag tone="slate">{svc.zone}</StatusTag>
                    </td>
                    <td className="px-4 py-2.5">
                      <StatusTag tone={svc.status === "UP" ? "blue" : "red"}>{svc.status}</StatusTag>
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-700">
                      {svc.latency_ms} ms
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-slate-600">
                      {formatTimestamp(svc.checked_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Panel className="p-4 space-y-3">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">Distribusi State Machine Pesanan</h2>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
          {ORDER_STATES.map((st) => {
            const count = orders.filter((o) => o.status === st).length;
            return (
              <div key={st} className="rounded border border-slate-200 bg-slate-50 p-3">
                <div className="truncate font-mono text-[10px] font-semibold text-slate-600">{st}</div>
                <div className="mt-1 font-mono text-xl font-bold tabular-nums text-slate-950">{count}</div>
              </div>
            );
          })}
        </div>
      </Panel>
    </section>
  );
}
