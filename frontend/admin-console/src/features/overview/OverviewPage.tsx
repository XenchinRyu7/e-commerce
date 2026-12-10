import { Link } from "react-router-dom";
import type { AuditEntry, Order, Payment, Product } from "../../domain/types";
import { formatIDR, formatTimestamp } from "../../utils/format";
import { Panel, StatusTag } from "../../components/ui/primitives";

interface OverviewPageProps {
  products: Product[];
  orders: Order[];
  payments: Payment[];
  auditLogs: AuditEntry[];
  isSuperAdmin: boolean;
  loading: boolean;
  error: string;
}

export function OverviewPage({
  products,
  orders,
  payments,
  auditLogs,
  isSuperAdmin,
  loading,
  error,
}: OverviewPageProps) {
  const activeProducts = products.filter((p) => p.status === "ACTIVE").length;
  const blockedProducts = products.filter((p) => p.status === "BLOCKED").length;
  const escrowTotal = payments
    .filter((p) => p.escrow_status === "HELD_IN_ESCROW")
    .reduce((sum, p) => sum + p.amount_idr, 0);

  return (
    <section className="space-y-5">
      <div>
        <h1 className="text-lg font-bold tracking-tight text-slate-950">Ringkasan Operasional</h1>
        <p className="text-xs text-slate-600">Data langsung dari layanan katalog, pesanan, pembayaran, dan IAM internal.</p>
      </div>

      {error && (
        <div role="alert" className="rounded-md border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Panel className="p-4">
          <div className="text-xs font-medium text-slate-600">Listing Katalog</div>
          <div className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-slate-950">
            {loading ? "..." : products.length}
          </div>
          <div className="mt-1 text-[11px] text-slate-600">
            {activeProducts} aktif, {blockedProducts} diblokir
          </div>
        </Panel>

        <Panel className="p-4">
          <div className="text-xs font-medium text-slate-600">Total Pesanan</div>
          <div className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-slate-950">
            {loading ? "..." : orders.length}
          </div>
          <div className="mt-1 text-[11px] text-slate-600">order-service</div>
        </Panel>

        <Panel className="p-4">
          <div className="text-xs font-medium text-slate-600">Dana Ditahan (Escrow)</div>
          <div className="mt-1.5 font-mono text-xl font-bold tabular-nums text-slate-950">
            {loading ? "..." : formatIDR(escrowTotal)}
          </div>
          <div className="mt-1 text-[11px] text-slate-600">{payments.length} transaksi tercatat</div>
        </Panel>

        <Panel className="p-4">
          <div className="text-xs font-medium text-slate-600">Entri Audit Log</div>
          <div className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-slate-950">
            {isSuperAdmin ? (loading ? "..." : auditLogs.length) : "N/A"}
          </div>
          <div className="mt-1 text-[11px] text-slate-600">
            {isSuperAdmin ? "internal-iam-service" : "Khusus Super Admin"}
          </div>
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Panel className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">Pesanan Terbaru</h2>
            <Link to="/orders" className="text-xs font-semibold text-blue-800 hover:underline">
              Lihat semua
            </Link>
          </div>
          {orders.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-600">Belum ada pesanan pada sesi ini.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-[11px] text-slate-600">
                  <tr>
                    <th className="px-4 py-2 font-semibold">Order ID</th>
                    <th className="px-4 py-2 font-semibold">Produk</th>
                    <th className="px-4 py-2 font-semibold">Status</th>
                    <th className="px-4 py-2 text-right font-semibold">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {orders.slice(0, 5).map((o) => (
                    <tr key={o.id}>
                      <td className="px-4 py-2.5 font-mono font-medium text-slate-900">{o.id}</td>
                      <td className="px-4 py-2.5 text-slate-700">{o.product_name}</td>
                      <td className="px-4 py-2.5">
                        <StatusTag tone={o.status === "PENDING_PAYMENT" ? "amber" : "blue"}>{o.status}</StatusTag>
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-900">
                        {formatIDR(o.total_price_idr)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

        <Panel className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">Aktivitas Audit Terbaru</h2>
            {isSuperAdmin && (
              <Link to="/audit" className="text-xs font-semibold text-blue-800 hover:underline">
                Buka audit log
              </Link>
            )}
          </div>
          {!isSuperAdmin ? (
            <div className="p-6 text-center text-xs text-slate-600">
              Akses audit log penuh hanya diberikan kepada peran SUPER_ADMIN.
            </div>
          ) : auditLogs.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-600">
              Belum ada aksi mutasi tercatat. Lakukan moderasi produk untuk melihat entri otomatis.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-[11px] text-slate-600">
                  <tr>
                    <th className="px-4 py-2 font-semibold">Actor</th>
                    <th className="px-4 py-2 font-semibold">Aksi</th>
                    <th className="px-4 py-2 text-right font-semibold">Waktu</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {auditLogs.slice(0, 5).map((a) => (
                    <tr key={a.id}>
                      <td className="px-4 py-2.5 font-mono text-slate-900">{a.actor_id}</td>
                      <td className="px-4 py-2.5 font-mono text-slate-700">
                        {a.method} {a.path}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-slate-600">{formatTimestamp(a.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      </div>
    </section>
  );
}
