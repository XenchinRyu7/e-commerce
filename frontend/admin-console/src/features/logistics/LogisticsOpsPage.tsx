import type { Order, Shipment } from "../../domain/types";
import { formatIDR, formatTimestamp } from "../../utils/format";
import { StatusTag } from "../../components/ui/primitives";
import { EmptyState, LoadingRows, MetricStrip, PageHeader, Section, StateBadge, TableWrap } from "../../components/ui/ops";

interface LogisticsOpsPageProps {
  shipments: Shipment[];
  orders: Order[];
  loading: boolean;
}

const COURIER_SLA = [
  { courier: "JNE Express", sla: 97.4, eta: "1–2 hari", ok: true },
  { courier: "SiCepat BEST", sla: 95.9, eta: "1–2 hari", ok: true },
  { courier: "J&T Reguler", sla: 93.2, eta: "2–3 hari", ok: false },
];

export function LogisticsOpsPage({ shipments, orders, loading }: LogisticsOpsPageProps) {
  const inTransit = shipments.filter((s) => s.status === "IN_TRANSIT").length;
  const failed = shipments.filter((s) => s.status === "FAILED").length;
  const shippedOrders = orders.filter((o) => o.status === "SHIPPED" || o.status === "DELIVERED").length;

  return (
    <div className="space-y-5">
      <PageHeader title="Logistik" />

      <MetricStrip
        items={[
          { label: "SLA rata-rata", value: "95,5%" },
          { label: "Total resi", value: String(shipments.length) },
          { label: "Dalam pengiriman", value: String(inTransit || shippedOrders) },
          { label: "Gagal kirim", value: String(failed), deltaTone: failed > 0 ? "down" : "neutral" },
        ]}
      />

      <Section title="SLA ekspedisi" count={COURIER_SLA.length}>
        <TableWrap>
          <table className="ops-table">
            <thead>
              <tr>
                <th>Ekspedisi</th>
                <th className="w-[32%]">On-time SLA</th>
                <th>Estimasi</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {COURIER_SLA.map((c) => (
                <tr key={c.courier}>
                  <td className="strong">{c.courier}</td>
                  <td>
                    <div className="flex items-center gap-2.5">
                      <div className="h-1 flex-1 overflow-hidden rounded-full bg-subtle">
                        <div className={`h-full rounded-full ${c.ok ? "bg-ink" : "bg-warn"}`} style={{ width: `${c.sla}%` }} />
                      </div>
                      <span className="w-12 text-right font-mono text-[12px] text-ink">
                        {c.sla.toFixed(1).replace(".", ",")}%
                      </span>
                    </div>
                  </td>
                  <td className="text-muted">{c.eta}</td>
                  <td>
                    <StatusTag tone={c.ok ? "ok" : "warn"}>{c.ok ? "Normal" : "Pantau"}</StatusTag>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      </Section>

      <Section title="Daftar resi" count={shipments.length}>
        {loading && shipments.length === 0 ? (
          <LoadingRows rows={5} />
        ) : shipments.length === 0 ? (
          <EmptyState message="Belum ada resi" />
        ) : (
          <TableWrap>
            <table className="ops-table">
              <thead>
                <tr>
                  <th>Shipment</th>
                  <th>Order</th>
                  <th>Kurir</th>
                  <th>No. resi</th>
                  <th className="num">Ongkir</th>
                  <th>Status</th>
                  <th className="num">Dibuat</th>
                </tr>
              </thead>
              <tbody>
                {shipments.map((s) => (
                  <tr key={s.id}>
                    <td className="id">{s.id}</td>
                    <td className="id">{s.order_id}</td>
                    <td className="strong">{s.courier}</td>
                    <td className="font-mono text-[12px] text-ink-2">{s.awb_number}</td>
                    <td className="num text-ink">{formatIDR(s.cost_idr)}</td>
                    <td>
                      <StateBadge domain="shipment" value={s.status} />
                    </td>
                    <td className="num text-[12px] text-muted">{formatTimestamp(s.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        )}
      </Section>
    </div>
  );
}
