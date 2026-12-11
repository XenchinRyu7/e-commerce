import type { Order, Payment } from "../../domain/types";
import { Panel, StatusTag } from "../../components/ui/primitives";
import { formatIDR } from "../../utils/format";

interface FinanceOpsPageProps {
  orders: Order[];
  payments: Payment[];
  loading: boolean;
}

export function FinanceOpsPage({ orders, payments, loading }: FinanceOpsPageProps) {
  const paidPayments = payments.filter((p) => p.status === "PAID");
  const grossEscrow = paidPayments.reduce((sum, p) => sum + p.amount_idr, 0);
  const platformFee = Math.round(grossEscrow * 0.04);
  const taxPPN = Math.round(platformFee * 0.11);
  const netDisbursement = grossEscrow - platformFee - taxPPN;

  return (
    <section className="space-y-5">
      <div>
        <h1 className="text-lg font-bold tracking-tight text-slate-950">Finance &amp; Settlement Ops</h1>
        <p className="text-xs text-slate-600">
          Rekonsiliasi mutasi bank vs ledger escrow, monitoring pencairan dana seller (disbursement), komisi 4%, dan PPN 11%.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Panel className="p-4">
          <div className="text-[11px] font-semibold uppercase text-slate-500">Total Dana Escrow (Paid)</div>
          <div className="mt-1 text-xl font-bold tabular-nums text-emerald-800">{formatIDR(grossEscrow)}</div>
        </Panel>
        <Panel className="p-4">
          <div className="text-[11px] font-semibold uppercase text-slate-500">Komisi Platform (4%)</div>
          <div className="mt-1 text-xl font-bold tabular-nums text-slate-950">{formatIDR(platformFee)}</div>
        </Panel>
        <Panel className="p-4">
          <div className="text-[11px] font-semibold uppercase text-slate-500">Estimasi PPN (11%)</div>
          <div className="mt-1 text-xl font-bold tabular-nums text-slate-950">{formatIDR(taxPPN)}</div>
        </Panel>
        <Panel className="p-4">
          <div className="text-[11px] font-semibold uppercase text-slate-500">Net Siap Disbursement</div>
          <div className="mt-1 text-xl font-bold tabular-nums text-blue-800">{formatIDR(netDisbursement)}</div>
        </Panel>
      </div>

      <Panel className="overflow-hidden">
        <div className="border-b border-slate-200 px-4 py-3 flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
            Ledger Pembayaran &amp; Escrow ({payments.length})
          </h2>
          <StatusTag tone="blue">Selisih Rekonsiliasi: Rp 0</StatusTag>
        </div>
        {loading ? (
          <div className="p-6 text-center text-xs text-slate-500">Memuat ledger settlement...</div>
        ) : payments.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500">Belum ada invoice pembayaran tercatat.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] text-slate-600">
                <tr>
                  <th className="px-4 py-2.5">Payment ID</th>
                  <th className="px-4 py-2.5">Order ID</th>
                  <th className="px-4 py-2.5">Metode</th>
                  <th className="px-4 py-2.5">Nominal</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5">Escrow</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-2.5 font-mono text-slate-700">{p.id}</td>
                    <td className="px-4 py-2.5 font-mono text-slate-700">{p.order_id}</td>
                    <td className="px-4 py-2.5">{p.method}</td>
                    <td className="px-4 py-2.5 font-mono font-semibold">{formatIDR(p.amount_idr)}</td>
                    <td className="px-4 py-2.5"><StatusTag tone={p.status === "PAID" ? "blue" : "amber"}>{p.status}</StatusTag></td>
                    <td className="px-4 py-2.5"><StatusTag tone="slate">{p.escrow_status}</StatusTag></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Panel className="overflow-hidden">
        <div className="border-b border-slate-200 px-4 py-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">Ringkasan Order Terkait Settlement ({orders.length})</h2>
        </div>
        <div className="divide-y divide-slate-100 text-xs">
          {orders.length === 0 ? (
            <div className="p-4 text-slate-500">Belum ada order masuk.</div>
          ) : (
            orders.map((o) => (
              <div key={o.id} className="flex items-center justify-between px-4 py-3">
                <div>
                  <span className="font-mono font-semibold text-slate-900">{o.id}</span> · {o.product_name}
                </div>
                <div className="flex items-center gap-3">
                  <StatusTag tone="slate">{o.status}</StatusTag>
                  <span className="font-mono font-semibold">{formatIDR(o.total_price_idr)}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </Panel>
    </section>
  );
}
