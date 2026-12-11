import type { ExternalUser, Payment, Shop } from "../../domain/types";
import { Button, Panel, StatusTag } from "../../components/ui/primitives";
import { formatIDR } from "../../utils/format";

interface FraudRiskPageProps {
  users: ExternalUser[];
  shops: Shop[];
  payments: Payment[];
  loading: boolean;
  onToggleUserStatus: (userId: string, nextStatus: "ACTIVE" | "FROZEN") => Promise<void>;
  onToggleShopActive: (shopId: string, active: boolean) => Promise<void>;
}

export function FraudRiskPage({
  users,
  shops,
  payments,
  loading,
  onToggleUserStatus,
  onToggleShopActive,
}: FraudRiskPageProps) {
  const frozenUsers = users.filter((u) => u.status === "FROZEN").length;
  const suspendedShops = shops.filter((s) => !s.active).length;
  const highValuePayments = payments.filter((p) => p.amount_idr >= 1000000);

  return (
    <section className="space-y-5">
      <div>
        <h1 className="text-lg font-bold tracking-tight text-slate-950">Fraud &amp; Risk Radar</h1>
        <p className="text-xs text-slate-600">
          Pantau transaksi mencurigakan (carding, wash trading, tuyul voucher) dan bekukan akun user atau toko secara instan.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Panel className="p-4">
          <div className="text-[11px] font-semibold uppercase text-slate-500">Total Akun Eksternal</div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-slate-950">{users.length}</div>
        </Panel>
        <Panel className="p-4">
          <div className="text-[11px] font-semibold uppercase text-slate-500">Akun Dibekukan</div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-red-700">{frozenUsers}</div>
        </Panel>
        <Panel className="p-4">
          <div className="text-[11px] font-semibold uppercase text-slate-500">Toko Disuspend</div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-amber-700">{suspendedShops}</div>
        </Panel>
        <Panel className="p-4">
          <div className="text-[11px] font-semibold uppercase text-slate-500">Transaksi Bernilai Tinggi</div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-slate-950">{highValuePayments.length}</div>
        </Panel>
      </div>

      <Panel className="overflow-hidden">
        <div className="border-b border-slate-200 px-4 py-3 flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">Kontrol Pembekuan Akun (Buyer &amp; Seller)</h2>
          <StatusTag tone="red">Scope: users:freeze</StatusTag>
        </div>
        {loading ? (
          <div className="p-6 text-center text-xs text-slate-500">Memuat daftar akun...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] text-slate-600">
                <tr>
                  <th className="px-4 py-2.5">User ID</th>
                  <th className="px-4 py-2.5">Nama / Email</th>
                  <th className="px-4 py-2.5">Peran</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5 text-right">Tindakan Risk</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-4 py-2.5 font-mono text-slate-700">{u.id}</td>
                    <td className="px-4 py-2.5">
                      <div className="font-medium text-slate-950">{u.name}</div>
                      <div className="font-mono text-slate-500">{u.email}</div>
                    </td>
                    <td className="px-4 py-2.5">
                      <StatusTag tone="slate">{u.active_shop_role || u.role}</StatusTag>
                    </td>
                    <td className="px-4 py-2.5">
                      <StatusTag tone={u.status === "FROZEN" ? "red" : "blue"}>{u.status}</StatusTag>
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <Button
                        compact
                        variant={u.status === "FROZEN" ? "outline" : "danger"}
                        onClick={() => void onToggleUserStatus(u.id, u.status === "FROZEN" ? "ACTIVE" : "FROZEN")}
                      >
                        {u.status === "FROZEN" ? "Pulihkan Akun" : "Bekukan Akun"}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Panel className="overflow-hidden">
          <div className="border-b border-slate-200 px-4 py-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">Pengawasan Toko ({shops.length})</h2>
          </div>
          <div className="divide-y divide-slate-100 text-xs">
            {shops.map((s) => (
              <div key={s.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div>
                  <div className="font-semibold text-slate-950">{s.name}</div>
                  <div className="font-mono text-slate-500">{s.id} · {s.tier} · {s.city}</div>
                </div>
                <Button
                  compact
                  variant={s.active ? "danger" : "outline"}
                  onClick={() => void onToggleShopActive(s.id, !s.active)}
                >
                  {s.active ? "Suspend Toko" : "Aktifkan Toko"}
                </Button>
              </div>
            ))}
          </div>
        </Panel>

        <Panel className="overflow-hidden">
          <div className="border-b border-slate-200 px-4 py-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">Monitor Transaksi &amp; Escrow</h2>
          </div>
          <div className="divide-y divide-slate-100 text-xs">
            {payments.length === 0 ? (
              <div className="p-4 text-slate-500">Belum ada transaksi tercatat.</div>
            ) : (
              payments.map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div>
                    <div className="font-mono font-semibold text-slate-900">{p.id} ({p.order_id})</div>
                    <div className="text-slate-500">{p.method} · Escrow: {p.escrow_status}</div>
                  </div>
                  <div className="text-right font-mono font-bold text-slate-950">{formatIDR(p.amount_idr)}</div>
                </div>
              ))
            )}
          </div>
        </Panel>
      </div>
    </section>
  );
}
