import type { Order, Payment } from "../../domain/types";
import { formatIDR, formatTimestamp } from "../../utils/format";
import { Panel, StatusTag } from "../../components/ui/primitives";

interface OrdersOpsPageProps {
  orders: Order[];
  payments: Payment[];
  loading: boolean;
}

export function OrdersOpsPage({ orders, payments, loading }: OrdersOpsPageProps) {
  return (
    <section className="space-y-4">
      <div>
        <h1 className="text-lg font-bold tracking-tight text-slate-950">Monitor Pesanan & Rekening Bersama</h1>
        <p className="text-xs text-slate-600">
          Tampilan lintas-pengguna dari GET /internal/v1/orders dan GET /internal/v1/payments.
        </p>
      </div>

      <Panel className="overflow-hidden">
        {loading ? (
          <div role="status" className="p-6 text-center text-xs text-slate-600">
            Memuat data pesanan...
          </div>
        ) : orders.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-600">
            Belum ada transaksi pesanan tercatat di sistem.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] text-slate-600">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Order ID</th>
                  <th className="px-4 py-2.5 font-semibold">Customer</th>
                  <th className="px-4 py-2.5 font-semibold">Item</th>
                  <th className="px-4 py-2.5 font-semibold">Order Status</th>
                  <th className="px-4 py-2.5 font-semibold">Escrow</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Nominal</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Dibuat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map((o) => {
                  const pay = payments.find((p) => p.order_id === o.id);
                  return (
                    <tr key={o.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-2.5 font-mono font-medium text-slate-900">{o.id}</td>
                      <td className="px-4 py-2.5 font-mono text-slate-600">{o.buyer_id}</td>
                      <td className="px-4 py-2.5 text-slate-900">
                        {o.product_name} (x{o.quantity})
                      </td>
                      <td className="px-4 py-2.5">
                        <StatusTag tone={o.status === "PENDING_PAYMENT" ? "amber" : "blue"}>{o.status}</StatusTag>
                      </td>
                      <td className="px-4 py-2.5">
                        <StatusTag tone={pay?.escrow_status === "HELD_IN_ESCROW" ? "blue" : "slate"}>
                          {pay?.escrow_status ?? "UNPAID"}
                        </StatusTag>
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-900">
                        {formatIDR(pay?.amount_idr ?? o.total_price_idr)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-slate-600">
                        {formatTimestamp(o.created_at)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </section>
  );
}
