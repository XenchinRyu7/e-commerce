import { useState } from "react";
import type { ExternalUser, Payment, Shop } from "../../domain/types";
import { formatIDR } from "../../utils/format";
import { accountRoleLabel, paymentMethodLabel } from "../../utils/labels";
import { Button, StatusTag } from "../../components/ui/primitives";
import {
  ConfirmDialog,
  EmptyState,
  LoadingRows,
  MetricStrip,
  PageHeader,
  Section,
  StateBadge,
  TableWrap,
} from "../../components/ui/ops";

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
  const highValuePayments = payments.filter((p) => p.amount_idr >= 1_000_000);

  return (
    <div className="space-y-5">
      <PageHeader title="Fraud & risk" />

      <MetricStrip
        items={[
          { label: "Total akun", value: String(users.length) },
          {
            label: "Dibekukan",
            value: String(frozenUsers),
            deltaTone: frozenUsers > 0 ? "down" : "neutral",
          },
          {
            label: "Toko disuspend",
            value: String(suspendedShops),
            deltaTone: suspendedShops > 0 ? "down" : "neutral",
          },
          {
            label: "Transaksi ≥ Rp 1 jt",
            value: String(highValuePayments.length),
            subtext: `dari ${payments.length} transaksi`,
          },
        ]}
      />

      <Section title="Akun pengguna" count={users.length}>
        {loading && users.length === 0 ? (
          <LoadingRows rows={5} />
        ) : users.length === 0 ? (
          <EmptyState message="Belum ada akun" />
        ) : (
          <TableWrap>
            <table className="ops-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Nama</th>
                  <th>Email</th>
                  <th>Peran</th>
                  <th>Status</th>
                  <th className="num">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => {
                  const isFrozen = u.status === "FROZEN";
                  return (
                    <tr key={u.id}>
                      <td className="id">{u.id}</td>
                      <td className="strong">{u.name}</td>
                      <td className="id">{u.email}</td>
                      <td className="text-ink-2">{accountRoleLabel(u.active_shop_role || u.role)}</td>
                      <td>
                        <StateBadge domain="account" value={u.status} />
                      </td>
                      <td className="text-right">
                        <Button
                          compact
                          variant={isFrozen ? "outline" : "danger"}
                          onClick={() =>
                            setConfirmState({
                              title: isFrozen ? `Pulihkan ${u.name}?` : `Bekukan ${u.name}?`,
                              message: isFrozen
                                ? `${u.email} akan kembali aktif untuk login dan transaksi.`
                                : `${u.email} akan dibekukan. Sesi login dan transaksi baru ditolak.`,
                              confirmLabel: isFrozen ? "Pulihkan" : "Bekukan",
                              destructive: !isFrozen,
                              run: () => onToggleUserStatus(u.id, isFrozen ? "ACTIVE" : "FROZEN"),
                            })
                          }
                        >
                          {isFrozen ? "Pulihkan" : "Bekukan"}
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </TableWrap>
        )}
      </Section>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <Section title="Toko" count={shops.length} className="xl:col-span-6">
          {shops.length === 0 ? (
            <EmptyState message="Belum ada toko" />
          ) : (
            <TableWrap>
              <table className="ops-table">
                <thead>
                  <tr>
                    <th>Toko</th>
                    <th>Kota</th>
                    <th>Status</th>
                    <th className="num">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {shops.map((s) => (
                    <tr key={s.id}>
                      <td className="strong">
                        {s.name}
                        {s.tier === "OFFICIAL_STORE" && (
                          <span className="ml-1.5 text-[11px] font-normal text-accent">Official</span>
                        )}
                      </td>
                      <td className="text-muted">{s.city}</td>
                      <td>
                        <StatusTag tone={s.active ? "ok" : "danger"}>{s.active ? "Aktif" : "Disuspend"}</StatusTag>
                      </td>
                      <td className="text-right">
                        <Button
                          compact
                          variant={s.active ? "danger" : "outline"}
                          onClick={() =>
                            setConfirmState({
                              title: s.active ? `Suspend ${s.name}?` : `Aktifkan ${s.name}?`,
                              message: s.active
                                ? `Katalog dan pesanan baru ${s.name} akan dinonaktifkan.`
                                : `${s.name} akan kembali beroperasi normal.`,
                              confirmLabel: s.active ? "Suspend" : "Aktifkan",
                              destructive: s.active,
                              run: () => onToggleShopActive(s.id, !s.active),
                            })
                          }
                        >
                          {s.active ? "Suspend" : "Aktifkan"}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
          )}
        </Section>

        <Section title="Transaksi" count={payments.length} className="xl:col-span-6">
          {payments.length === 0 ? (
            <EmptyState message="Belum ada transaksi" />
          ) : (
            <TableWrap>
              <table className="ops-table">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Metode</th>
                    <th>Escrow</th>
                    <th className="num">Nominal</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((p) => (
                    <tr key={p.id}>
                      <td className="id">{p.order_id}</td>
                      <td className="text-ink-2">{paymentMethodLabel(p.method)}</td>
                      <td>
                        <StateBadge domain="escrow" value={p.escrow_status} />
                      </td>
                      <td className="num text-ink">{formatIDR(p.amount_idr)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
          )}
        </Section>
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
    </div>
  );
}
