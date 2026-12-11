import { useMemo, useState } from "react";
import type { Order, Payment } from "../../domain/types";
import { formatIDR, formatIDRCompact, formatTimestamp } from "../../utils/format";
import { paymentMethodLabel } from "../../utils/labels";
import {
  EmptyState,
  LoadingRows,
  MetricStrip,
  PageHeader,
  Section,
  Segmented,
  StateBadge,
  TableWrap,
} from "../../components/ui/ops";

interface FinanceOpsPageProps {
  orders: Order[];
  payments: Payment[];
  loading: boolean;
}

type PayFilter = "ALL" | "PAID" | "PENDING";

export function FinanceOpsPage({ orders, payments, loading }: FinanceOpsPageProps) {
  const [filter, setFilter] = useState<PayFilter>("ALL");

  const orderById = useMemo(() => new Map(orders.map((o) => [o.id, o])), [orders]);
  const filtered = useMemo(
    () => (filter === "ALL" ? payments : payments.filter((p) => p.status === filter)),
    [payments, filter],
  );

  const paidPayments = payments.filter((p) => p.status === "PAID");
  const grossEscrow = paidPayments.reduce((sum, p) => sum + p.amount_idr, 0);
  const platformFee = Math.round(grossEscrow * 0.04);
  const taxPPN = Math.round(platformFee * 0.11);
  const netDisbursement = grossEscrow - platformFee - taxPPN;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Finance & settlement"
        actions={
          <Segmented<PayFilter>
            value={filter}
            onChange={setFilter}
            options={[
              { value: "ALL", label: "Semua" },
              { value: "PAID", label: "Lunas" },
              { value: "PENDING", label: "Menunggu" },
            ]}
          />
        }
      />

      <MetricStrip
        items={[
          { label: "Escrow lunas", value: formatIDRCompact(grossEscrow), subtext: `${paidPayments.length} transaksi` },
          { label: "Komisi 4%", value: formatIDRCompact(platformFee) },
          { label: "PPN 11%", value: formatIDRCompact(taxPPN) },
          { label: "Net disbursement", value: formatIDRCompact(netDisbursement) },
        ]}
      />

      <Section title="Ledger pembayaran" count={filtered.length}>
        {loading && payments.length === 0 ? (
          <LoadingRows rows={5} />
        ) : filtered.length === 0 ? (
          <EmptyState message="Tidak ada transaksi" />
        ) : (
          <TableWrap>
            <table className="ops-table">
              <thead>
                <tr>
                  <th>Payment</th>
                  <th>Order</th>
                  <th>Item</th>
                  <th>Metode</th>
                  <th>Pembayaran</th>
                  <th>Escrow</th>
                  <th className="num">Nominal</th>
                  <th className="num">Waktu</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => {
                  const order = orderById.get(p.order_id);
                  return (
                    <tr key={p.id}>
                      <td className="id">{p.id}</td>
                      <td className="id">{p.order_id}</td>
                      <td className="strong max-w-[200px] truncate">{order?.product_name ?? "—"}</td>
                      <td className="text-ink-2">{paymentMethodLabel(p.method)}</td>
                      <td>
                        <StateBadge domain="payment" value={p.status} />
                      </td>
                      <td>
                        <StateBadge domain="escrow" value={p.escrow_status} />
                      </td>
                      <td className="num text-ink">{formatIDR(p.amount_idr)}</td>
                      <td className="num text-[12px] text-muted">{formatTimestamp(p.created_at)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </TableWrap>
        )}
      </Section>
    </div>
  );
}
