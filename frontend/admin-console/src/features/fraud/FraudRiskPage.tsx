import { useState } from "react";
import type { ExternalUser, Payment, Shop } from "../../domain/types";
import { Button, Panel, StatusTag } from "../../components/ui/primitives";
import { ConfirmDialog, MetricStrip } from "../../components/ui/ops";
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
  const [confirmState, setConfirmState] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    destructive: boolean;
    run: () => Promise<void>;
  } | null>(null);

  const frozenUsers = users.filter((u) => u.status === "FROZEN").length;
  const suspendedShops = shops.filter((s) => !s.active).length;
  const highValuePayments = payments.filter((p) => p.amount_idr >= 1000000);

  return (
    <section className="space-y-5">
      <h1 className="text-lg font-bold tracking-tight text-[#101828]">Fraud &amp; Risk</h1>

      <MetricStrip
        items={[
          { label: "Total Akun", value: String(users.length) },
          {
            label: "Akun Dibekukan",
            value: String(frozenUsers),
            delta: frozenUsers > 0 ? "Review" : "Normal",
            deltaTone: frozenUsers > 0 ? "down" : "neutral",
          },
          {
            label: "Toko Disuspend",
            value: String(suspendedShops),
            deltaTone: suspendedShops > 0 ? "down" : "neutral",
          },
          {
            label: "Transaksi >= Rp 1 Jt",
            value: String(highValuePayments.length),
            subtext: `${payments.length} total pembayaran`,
          },
        ]}
      />

      <Panel className="overflow-hidden">
        <div className="border-b border-[#E4E7EC] px-4 py-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#344054]">Akun Pengguna</h2>
        </div>
        {loading ? (
          <div className="p-6 text-center text-xs text-[#667085]">Memuat daftar akun...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E4E7EC] bg-[#F9FAFB] text-[11px] text-[#475467]">
                <tr>
                  <th className="px-4 py-2.5">User ID</th>
                  <th className="px-4 py-2.5">Nama / Email</th>
                  <th className="px-4 py-2.5">Peran</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5 text-right">Tindakan Risk</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2F4F7]">
                {users.map((u) => {
                  const isFrozen = u.status === "FROZEN";
                  return (
                    <tr key={u.id} className="hover:bg-[#F9FAFB]">
                      <td className="px-4 py-2.5 font-mono text-[#475467]">{u.id}</td>
                      <td className="px-4 py-2.5">
                        <div className="font-medium text-[#101828]">{u.name}</div>
                        <div className="font-mono text-[#667085]">{u.email}</div>
                      </td>
                      <td className="px-4 py-2.5">
                        <StatusTag tone="slate">{u.active_shop_role || u.role}</StatusTag>
                      </td>
                      <td className="px-4 py-2.5">
                        <StatusTag tone={isFrozen ? "red" : "blue"}>{u.status}</StatusTag>
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <Button
                          compact
                          variant={isFrozen ? "outline" : "danger"}
                          onClick={() =>
                            setConfirmState({
                              title: isFrozen ? `Pulihkan akun ${u.name}?` : `Bekukan akun ${u.name}?`,
                              message: isFrozen
                                ? `Akun ${u.email} akan diaktifkan kembali dan dapat login serta bertransaksi.`
                                : `Akun ${u.email} akan dibekukan. Sesi login dan transaksi baru akan ditolak sampai dipulihkan.`,
                              confirmLabel: isFrozen ? "Pulihkan Akun" : "Bekukan Akun",
                              destructive: !isFrozen,
                              run: () => onToggleUserStatus(u.id, isFrozen ? "ACTIVE" : "FROZEN"),
                            })
                          }
                        >
                          {isFrozen ? "Pulihkan Akun" : "Bekukan Akun"}
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Panel className="overflow-hidden">
          <div className="border-b border-[#E4E7EC] px-4 py-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#344054]">Pengawasan Toko ({shops.length})</h2>
          </div>
          <div className="divide-y divide-[#F2F4F7] text-xs">
            {shops.map((s) => (
              <div key={s.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div>
                  <div className="font-semibold text-[#101828]">{s.name}</div>
                  <div className="font-mono text-[#667085]">{s.id} · {s.tier} · {s.city}</div>
                </div>
                <Button
                  compact
                  variant={s.active ? "danger" : "outline"}
                  onClick={() =>
                    setConfirmState({
                      title: s.active ? `Suspend toko ${s.name}?` : `Aktifkan kembali ${s.name}?`,
                      message: s.active
                        ? `Toko ${s.name} akan dinonaktifkan dari operasional katalog dan pesanan baru.`
                        : `Toko ${s.name} akan kembali beroperasi secara normal.`,
                      confirmLabel: s.active ? "Suspend Toko" : "Aktifkan Toko",
                      destructive: s.active,
                      run: () => onToggleShopActive(s.id, !s.active),
                    })
                  }
                >
                  {s.active ? "Suspend Toko" : "Aktifkan Toko"}
                </Button>
              </div>
            ))}
          </div>
        </Panel>

        <Panel className="overflow-hidden">
          <div className="border-b border-[#E4E7EC] px-4 py-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#344054]">Monitor Transaksi &amp; Escrow</h2>
          </div>
          <div className="divide-y divide-[#F2F4F7] text-xs">
            {payments.length === 0 ? (
              <div className="p-4 text-[#667085]">Belum ada transaksi tercatat.</div>
            ) : (
              payments.map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div>
                    <div className="font-mono font-semibold text-[#101828]">{p.id} ({p.order_id})</div>
                    <div className="text-[#667085]">{p.method} · Escrow: {p.escrow_status}</div>
                  </div>
                  <div className="text-right font-mono font-bold text-[#101828]">{formatIDR(p.amount_idr)}</div>
                </div>
              ))
            )}
          </div>
        </Panel>
      </div>

      <ConfirmDialog
        open={Boolean(confirmState)}
        title={confirmState?.title ?? ""}
        message={confirmState?.message ?? ""}
        confirmLabel={confirmState?.confirmLabel}
        destructive={confirmState?.destructive}
        onCancel={() => setConfirmState(null)}
        onConfirm={() => {
          const fn = confirmState?.run;
          setConfirmState(null);
          if (fn) void fn();
        }}
      />
    </section>
  );
}
