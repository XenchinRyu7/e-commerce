import type { Order, Shipment } from "../../domain/types";
import { Panel, StatusTag } from "../../components/ui/primitives";
import { formatIDR } from "../../utils/format";

interface LogisticsOpsPageProps {
  shipments: Shipment[];
  orders: Order[];
  loading: boolean;
}

const COURIER_SLA = [
  { courier: "JNE Express", sla: "97.4%", eta: "1-2 hari", status: "HEALTHY" },
  { courier: "SiCepat BEST", sla: "95.9%", eta: "1-2 hari", status: "HEALTHY" },
  { courier: "J&T Reguler", sla: "93.2%", eta: "2-3 hari", status: "WATCH" },
];

export function LogisticsOpsPage({ shipments, orders, loading }: LogisticsOpsPageProps) {
  const shippedOrders = orders.filter((o) => o.status === "SHIPPED" || o.status === "DELIVERED").length;

  return (
    <section className="space-y-5">
      <div>
        <h1 className="text-lg font-bold tracking-tight text-slate-950">Logistics &amp; Courier Ops</h1>
        <p className="text-xs text-slate-600">
          Pantau performa SLA kurir, tracking resi/AWB, penanganan paket nyangkut/hilang, dan tarif wilayah.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Panel className="p-4">
          <div className="text-[11px] font-semibold uppercase text-slate-500">Avg SLA Kurir</div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-teal-800">95.5%</div>
        </Panel>
        <Panel className="p-4">
          <div className="text-[11px] font-semibold uppercase text-slate-500">Total Resi Aktif</div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-slate-950">{shipments.length}</div>
        </Panel>
        <Panel className="p-4">
          <div className="text-[11px] font-semibold uppercase text-slate-500">Order Dalam Pengiriman</div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-slate-950">{shippedOrders}</div>
        </Panel>
        <Panel className="p-4">
          <div className="text-[11px] font-semibold uppercase text-slate-500">Partner Ekspedisi</div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-slate-950">{COURIER_SLA.length}</div>
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {COURIER_SLA.map((c) => (
          <Panel key={c.courier} className="p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-slate-950">{c.courier}</span>
              <StatusTag tone={c.status === "HEALTHY" ? "blue" : "amber"}>{c.status}</StatusTag>
            </div>
            <div className="text-xs text-slate-600">On-Time SLA: <strong className="font-mono text-slate-950">{c.sla}</strong> · ETA: {c.eta}</div>
          </Panel>
        ))}
      </div>

      <Panel className="overflow-hidden">
        <div className="border-b border-slate-200 px-4 py-3 flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">Daftar Pengiriman &amp; Resi (AWB)</h2>
          <StatusTag tone="blue">Scope: logistics:read</StatusTag>
        </div>
        {loading ? (
          <div className="p-6 text-center text-xs text-slate-500">Memuat data pengiriman...</div>
        ) : shipments.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500">Belum ada resi pengiriman yang diterbitkan.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] text-slate-600">
                <tr>
                  <th className="px-4 py-2.5">Shipment ID</th>
                  <th className="px-4 py-2.5">Order ID</th>
                  <th className="px-4 py-2.5">Kurir</th>
                  <th className="px-4 py-2.5">No. Resi (AWB)</th>
                  <th className="px-4 py-2.5">Ongkir</th>
                  <th className="px-4 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {shipments.map((s) => (
                  <tr key={s.id}>
                    <td className="px-4 py-2.5 font-mono text-slate-700">{s.id}</td>
                    <td className="px-4 py-2.5 font-mono text-slate-700">{s.order_id}</td>
                    <td className="px-4 py-2.5 font-semibold">{s.courier}</td>
                    <td className="px-4 py-2.5 font-mono">{s.awb_number}</td>
                    <td className="px-4 py-2.5 font-mono">{formatIDR(s.cost_idr)}</td>
                    <td className="px-4 py-2.5"><StatusTag tone="blue">{s.status}</StatusTag></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </section>
  );
}
