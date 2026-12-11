import { useMemo, useState } from "react";
import type { Product, StaffRole } from "../../domain/types";
import { formatIDR } from "../../utils/format";
import { STAFF_ROLE_LABEL } from "../../utils/labels";
import { Button, Input, StatusTag } from "../../components/ui/primitives";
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

interface ModerationPageProps {
  role: StaffRole;
  products: Product[];
  loading: boolean;
  onModerate: (productId: string, status: "ACTIVE" | "BLOCKED", reason: string) => Promise<void>;
}

type FilterStatus = "ALL" | "ACTIVE" | "BLOCKED";

export function ModerationPage({ role, products, loading, onModerate }: ModerationPageProps) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<FilterStatus>("ALL");
  const [reason, setReason] = useState("Pelanggaran kebijakan katalog");
  const [busyId, setBusyId] = useState("");
  const [pendingBlock, setPendingBlock] = useState<Product | null>(null);

  const canModerate = role === "SUPER_ADMIN" || role === "TRUST_SAFETY";

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      const okStatus = statusFilter === "ALL" || p.status === statusFilter;
      const okQuery =
        !q ||
        p.id.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        p.merchant_id.toLowerCase().includes(q);
      return okStatus && okQuery;
    });
  }, [products, query, statusFilter]);

  const activeCount = products.filter((p) => p.status === "ACTIVE").length;
  const blockedCount = products.filter((p) => p.status === "BLOCKED").length;
  const lowStockCount = products.filter((p) => p.stock <= 5).length;

  const runAction = async (id: string, nextStatus: "ACTIVE" | "BLOCKED") => {
    setBusyId(id);
    try {
      await onModerate(id, nextStatus, reason.trim() || "Moderasi internal");
    } finally {
      setBusyId("");
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Moderasi katalog"
        actions={
          <>
            {!canModerate && <StatusTag tone="neutral">Hanya baca · {STAFF_ROLE_LABEL[role]}</StatusTag>}
            <Segmented<FilterStatus>
              value={statusFilter}
              onChange={setStatusFilter}
              options={[
                { value: "ALL", label: "Semua" },
                { value: "ACTIVE", label: "Aktif" },
                { value: "BLOCKED", label: "Diblokir" },
              ]}
            />
          </>
        }
      />

      <MetricStrip
        items={[
          { label: "Total SKU", value: String(products.length), onClick: () => setStatusFilter("ALL") },
          { label: "Aktif", value: String(activeCount), onClick: () => setStatusFilter("ACTIVE") },
          {
            label: "Diblokir",
            value: String(blockedCount),
            deltaTone: blockedCount > 0 ? "down" : "neutral",
            onClick: () => setStatusFilter("BLOCKED"),
          },
          { label: "Stok ≤ 5", value: String(lowStockCount) },
        ]}
      />

      <Section
        title="Katalog"
        count={filtered.length}
        action={
          <div className="flex items-center gap-2">
            <Input
              aria-label="Cari produk"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari SKU, produk, toko..."
              className="h-7 w-48 text-[12px]"
            />
            {canModerate && (
              <Input
                aria-label="Alasan moderasi"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Alasan audit"
                className="hidden h-7 w-56 text-[12px] md:flex"
              />
            )}
          </div>
        }
      >
        {loading && products.length === 0 ? (
          <LoadingRows rows={5} />
        ) : filtered.length === 0 ? (
          <EmptyState message="Tidak ada produk yang cocok" />
        ) : (
          <TableWrap>
            <table className="ops-table">
              <thead>
                <tr>
                  <th>SKU</th>
                  <th>Produk</th>
                  <th>Toko</th>
                  <th className="num">Harga</th>
                  <th className="num">Stok</th>
                  <th>Status</th>
                  {canModerate && <th className="num">Aksi</th>}
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => (
                  <tr key={p.id}>
                    <td className="id">{p.id}</td>
                    <td className="strong max-w-[240px] truncate">{p.name}</td>
                    <td className="id">{p.merchant_id}</td>
                    <td className="num text-ink">{formatIDR(p.price_idr)}</td>
                    <td className="num">{p.stock}</td>
                    <td>
                      <StateBadge domain="account" value={p.status} />
                    </td>
                    {canModerate && (
                      <td className="text-right">
                        {p.status === "ACTIVE" ? (
                          <Button
                            variant="danger"
                            compact
                            disabled={busyId === p.id}
                            onClick={() => setPendingBlock(p)}
                          >
                            Blokir
                          </Button>
                        ) : (
                          <Button
                            variant="outline"
                            compact
                            disabled={busyId === p.id}
                            onClick={() => void runAction(p.id, "ACTIVE")}
                          >
                            Pulihkan
                          </Button>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        )}
      </Section>

      <ConfirmDialog
        open={Boolean(pendingBlock)}
        title={`Blokir ${pendingBlock?.name ?? ""}?`}
        message={`SKU ${pendingBlock?.id ?? ""} akan disembunyikan dari katalog. Alasan: "${reason.trim() || "Moderasi internal"}".`}
        confirmLabel="Blokir produk"
        destructive
        onCancel={() => setPendingBlock(null)}
        onConfirm={() => {
          const target = pendingBlock;
          setPendingBlock(null);
          if (target) void runAction(target.id, "BLOCKED");
        }}
      />
    </div>
  );
}
