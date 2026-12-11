import { useMemo, useState } from "react";
import type { Order, Payment, StaffRole } from "../../domain/types";
import { formatIDR, formatIDRCompact, formatTimestamp } from "../../utils/format";
import { STAFF_ROLE_LABEL } from "../../utils/labels";
import { Button, StatusTag } from "../../components/ui/primitives";
import {
  ConfirmDialog,
  EmptyState,
  LoadingRows,
  MetricStrip,
  PageHeader,
  Section,
  Segmented,
  StateBadge,
  TableWrap,
} from "../../components/ui/ops";

interface OrdersOpsPageProps {
  role: StaffRole;
  orders: Order[];
  payments: Payment[];
  loading: boolean;
  onOverrideStatus: (orderId: string, nextStatus: string) => Promise<void>;
}

type StatusFilter = "ALL" | "DISPUTED" | "PROCESSING" | "COMPLETED" | "CANCELLED";

export function OrdersOpsPage({ role, orders, payments, loading, onOverrideStatus }: OrdersOpsPageProps) {
  const [filter, setFilter] = useState<StatusFilter>("ALL");
  const [busyId, setBusyId] = useState("");
  const [pendingCancel, setPendingCancel] = useState<Order | null>(null);
  const canIntervene = role === "SUPER_ADMIN" || role === "CS_AGENT";

  const paymentByOrder = useMemo(() => new Map(payments.map((p) => [p.order_id, p])), [payments]);

  const filtered = useMemo(
    () => (filter === "ALL" ? orders : orders.filter((o) => o.status === filter)),
    [orders, filter],
  );

  const disputed = orders.filter((o) => o.status === "DISPUTED").length;
  const active = orders.filter((o) => o.status === "PROCESSING" || o.status === "SHIPPED").length;
  const totalValue = orders.reduce((s, o) => s + o.total_price_idr, 0);

  const runOverride = async (orderId: string, nextStatus: string) => {
    setBusyId(orderId);
    try {
      await onOverrideStatus(orderId, nextStatus);
    } finally {
      setBusyId("");
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Resolusi & pesanan"
        actions={
          <>
            {!canIntervene && <StatusTag tone="neutral">Hanya baca · {STAFF_ROLE_LABEL[role]}</StatusTag>}
            <Segmented<StatusFilter>
              value={filter}
              onChange={setFilter}
              options={[
                { value: "ALL", label: "Semua" },
                { value: "DISPUTED", label: "Sengketa" },
                { value: "PROCESSING", label: "Diproses" },
                { value: "COMPLETED", label: "Selesai" },
                { value: "CANCELLED", label: "Batal" },
              ]}
            />
          </>
        }
      />

      <MetricStrip
        items={[
          { label: "Total pesanan", value: String(orders.length), onClick: () => setFilter("ALL") },
          {
            label: "Sengketa terbuka",
            value: String(disputed),
            deltaTone: disputed > 0 ? "down" : "neutral",
            onClick: () => setFilter("DISPUTED"),
          },
          { label: "Sedang diproses", value: String(active), onClick: () => setFilter("PROCESSING") },
          { label: "Nilai transaksi", value: formatIDRCompact(totalValue) },
        ]}
      />

      <Section title="Pesanan" count={filtered.length}>
        {loading && orders.length === 0 ? (
          <LoadingRows rows={5} />
        ) : filtered.length === 0 ? (
          <EmptyState message="Tidak ada pesanan" />
        ) : (
          <TableWrap>
            <table className="ops-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Pembeli</th>
                  <th>Produk</th>
                  <th>Status</th>
                  <th>Escrow</th>
                  <th className="num">Total</th>
                  <th className="num">Dibuat</th>
                  {canIntervene && <th className="num">Aksi</th>}
                </tr>
              </thead>
              <tbody>
                {filtered.map((o) => {
                  const pay = paymentByOrder.get(o.id);
                  const isBusy = busyId === o.id;
                  return (
                    <tr key={o.id}>
                      <td className="id">{o.id}</td>
                      <td className="id">{o.buyer_id}</td>
                      <td className="strong max-w-[220px] truncate">
                        {o.product_name}
                        {o.quantity > 1 && <span className="ml-1 font-mono text-[12px] text-faint">×{o.quantity}</span>}
                      </td>
                      <td>
                        <StateBadge domain="order" value={o.status} />
                      </td>
                      <td>
                        <StateBadge domain="escrow" value={pay?.escrow_status ?? "WAITING_PAYMENT"} />
                      </td>
                      <td className="num text-ink">{formatIDR(pay?.amount_idr ?? o.total_price_idr)}</td>
                      <td className="num text-[12px] text-muted">{formatTimestamp(o.created_at)}</td>
                      {canIntervene && (
                        <td className="text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <Button
                              variant="outline"
                              compact
                              disabled={isBusy || o.status === "COMPLETED"}
                              onClick={() => void runOverride(o.id, "COMPLETED")}
                            >
                              Selesaikan
                            </Button>
                            <Button
                              variant="danger"
                              compact
                              disabled={isBusy || o.status === "CANCELLED"}
                              onClick={() => setPendingCancel(o)}
                            >
                              Batalkan
                            </Button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </TableWrap>
        )}
      </Section>

      <ConfirmDialog
        open={Boolean(pendingCancel)}
        title={`Batalkan ${pendingCancel?.id ?? ""}?`}
        message={`Pesanan ${pendingCancel?.product_name ?? ""} akan dibatalkan dan dicatat ke audit log.`}
        confirmLabel="Batalkan pesanan"
        destructive
        onCancel={() => setPendingCancel(null)}
        onConfirm={() => {
          const target = pendingCancel;
          setPendingCancel(null);
          if (target) void runOverride(target.id, "CANCELLED");
        }}
      />
    </div>
  );
}
