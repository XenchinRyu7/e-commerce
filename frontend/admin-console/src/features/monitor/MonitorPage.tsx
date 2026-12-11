import { RefreshCw } from "lucide-react";
import type { Order, Payment, ServiceHealth } from "../../domain/types";
import { formatIDRCompact, formatTimestamp } from "../../utils/format";
import { stateOf } from "../../utils/labels";
import { Button, StatusTag } from "../../components/ui/primitives";
import { EmptyState, LoadingRows, MetricStrip, PageHeader, Section, TableWrap } from "../../components/ui/ops";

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

const BAR_TONE = {
  ok: "bg-ok",
  info: "bg-info",
  warn: "bg-warn",
  danger: "bg-danger",
  neutral: "bg-faint",
} as const;

export function MonitorPage({ health, orders, payments, loading, onRefresh }: MonitorPageProps) {
  const upCount = health.filter((s) => s.status === "UP").length;
  const avgLatency =
    health.length > 0 ? Math.round(health.reduce((sum, s) => sum + s.latency_ms, 0) / health.length) : 0;
  const heldEscrow = payments
    .filter((p) => p.escrow_status.startsWith("HELD"))
    .reduce((sum, p) => sum + p.amount_idr, 0);

  const dist = ORDER_STATES.map((st) => ({
    key: st,
    meta: stateOf("order", st),
    count: orders.filter((o) => o.status === st).length,
  }));
  const totalOrders = orders.length || 1;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Status layanan"
        actions={
          <Button variant="outline" compact onClick={onRefresh} disabled={loading}>
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Cek ulang
          </Button>
        }
      />

      <MetricStrip
        columns={3}
        items={[
          {
            label: "Layanan online",
            value: `${upCount} / ${health.length}`,
            delta: health.length > 0 && upCount === health.length ? "100%" : undefined,
            deltaTone: upCount === health.length ? "up" : "down",
          },
          { label: "Latensi rata-rata", value: `${avgLatency} ms` },
          { label: "Escrow ditahan", value: formatIDRCompact(heldEscrow), subtext: `${payments.length} transaksi` },
        ]}
      />

      <Section title="Layanan" count={health.length}>
        {loading && health.length === 0 ? (
          <LoadingRows rows={5} />
        ) : health.length === 0 ? (
          <EmptyState message="Belum ada data probe" />
        ) : (
          <TableWrap>
            <table className="ops-table">
              <thead>
                <tr>
                  <th>Layanan</th>
                  <th>Zona</th>
                  <th>Status</th>
                  <th className="num">Latensi</th>
                  <th className="num">Diperiksa</th>
                </tr>
              </thead>
              <tbody>
                {health.map((svc) => (
                  <tr key={svc.name}>
                    <td className="strong font-mono text-[12px]">{svc.name}</td>
                    <td className="text-muted">{svc.zone}</td>
                    <td>
                      <StatusTag tone={svc.status === "UP" ? "ok" : "danger"}>
                        {svc.status === "UP" ? "Online" : "Offline"}
                      </StatusTag>
                    </td>
                    <td className="num text-ink">{svc.latency_ms} ms</td>
                    <td className="num text-[12px] text-muted">{formatTimestamp(svc.checked_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        )}
      </Section>

      <Section title="Distribusi pesanan" count={orders.length} flush={false}>
        <div className="space-y-4">
          <div className="flex h-2 w-full overflow-hidden rounded-full bg-subtle">
            {dist.map((d) =>
              d.count > 0 ? (
                <div
                  key={d.key}
                  style={{ width: `${(d.count / totalOrders) * 100}%` }}
                  className={BAR_TONE[d.meta.tone]}
                  title={`${d.meta.label}: ${d.count}`}
                />
              ) : null,
            )}
          </div>
          <div className="grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-4 lg:grid-cols-7">
            {dist.map((d) => (
              <div key={d.key} className="flex items-center justify-between border-t border-line pt-2 sm:block sm:border-t-0 sm:pt-0">
                <StatusTag tone={d.meta.tone}>{d.meta.label}</StatusTag>
                <div className="font-mono text-[15px] font-semibold text-ink tnum sm:mt-1">{d.count}</div>
              </div>
            ))}
          </div>
        </div>
      </Section>
    </div>
  );
}
