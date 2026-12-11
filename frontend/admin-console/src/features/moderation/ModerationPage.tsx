import { useMemo, useState } from "react";
import type { Product, StaffRole } from "../../domain/types";
import { formatIDR } from "../../utils/format";
import { Button, Input, Panel, StatusTag } from "../../components/ui/primitives";
import { ConfirmDialog, MetricStrip } from "../../components/ui/ops";

interface ModerationPageProps {
  role: StaffRole;
  products: Product[];
  loading: boolean;
  onModerate: (productId: string, status: "ACTIVE" | "BLOCKED", reason: string) => Promise<void>;
}

export function ModerationPage({ role, products, loading, onModerate }: ModerationPageProps) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "BLOCKED">("ALL");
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
    <section className="space-y-4">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <h1 className="text-lg font-bold tracking-tight text-[#101828]">Moderasi Katalog</h1>
        {!canModerate && <StatusTag tone="amber">Read-only ({role})</StatusTag>}
      </div>

      <MetricStrip
        columns={4}
        items={[
          { label: "Total SKU", value: String(products.length), onClick: () => setStatusFilter("ALL") },
          { label: "SKU Aktif", value: String(activeCount), onClick: () => setStatusFilter("ACTIVE") },
          {
            label: "SKU Diblokir",
            value: String(blockedCount),
            deltaTone: blockedCount > 0 ? "down" : "neutral",
            onClick: () => setStatusFilter("BLOCKED"),
          },
          { label: "Stok Menipis", value: String(lowStockCount), subtext: "Stok <= 5 unit" },
        ]}
      />

      <Panel className="p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div>
            <label htmlFor="mod-search" className="mb-1 block text-xs font-semibold text-[#344054]">
              Cari Produk / Toko
            </label>
            <Input
              id="mod-search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Contoh: prd_001"
            />
          </div>

          <div>
            <label htmlFor="mod-reason" className="mb-1 block text-xs font-semibold text-[#344054]">
              Catatan Alasan Audit
            </label>
            <Input
              id="mod-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              disabled={!canModerate}
            />
          </div>

          <div>
            <span className="mb-1 block text-xs font-semibold text-[#344054]">Filter Status</span>
            <div className="flex gap-1.5">
              {(["ALL", "ACTIVE", "BLOCKED"] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  aria-pressed={statusFilter === st}
                  onClick={() => setStatusFilter(st)}
                  className={`min-h-11 sm:min-h-9 flex-1 rounded-md border text-xs font-medium ${
                    statusFilter === st
                      ? "border-[#101828] bg-[#101828] text-white"
                      : "border-[#D0D5DD] bg-white text-[#344054] hover:bg-[#F9FAFB]"
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>
        </div>
      </Panel>

      <Panel className="overflow-hidden">
        {loading ? (
          <div role="status" className="p-6 text-center text-xs text-[#667085]">
            Memuat data katalog...
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#667085]">Tidak ada produk yang cocok dengan filter.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E4E7EC] bg-[#F9FAFB] text-[11px] text-[#475467]">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Product ID</th>
                  <th className="px-4 py-2.5 font-semibold">Nama Produk</th>
                  <th className="px-4 py-2.5 font-semibold">Toko</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Harga</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Stok</th>
                  <th className="px-4 py-2.5 font-semibold">Status</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Tindakan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2F4F7]">
                {filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-[#F9FAFB]">
                    <td className="px-4 py-2.5 font-mono text-[#475467]">{p.id}</td>
                    <td className="px-4 py-2.5 font-medium text-[#101828]">{p.name}</td>
                    <td className="px-4 py-2.5 font-mono text-[#667085]">{p.merchant_id}</td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[#101828]">
                      {formatIDR(p.price_idr)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[#344054]">{p.stock}</td>
                    <td className="px-4 py-2.5">
                      <StatusTag tone={p.status === "ACTIVE" ? "blue" : "red"}>{p.status}</StatusTag>
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      {p.status === "ACTIVE" ? (
                        <Button
                          variant="danger"
                          compact
                          disabled={!canModerate || busyId === p.id}
                          onClick={() => setPendingBlock(p)}
                        >
                          {busyId === p.id ? "Memproses..." : "Blokir"}
                        </Button>
                      ) : (
                        <Button
                          variant="outline"
                          compact
                          disabled={!canModerate || busyId === p.id}
                          onClick={() => void runAction(p.id, "ACTIVE")}
                        >
                          {busyId === p.id ? "Memproses..." : "Pulihkan"}
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <ConfirmDialog
        open={Boolean(pendingBlock)}
        title={`Blokir produk ${pendingBlock?.name ?? ""}?`}
        message={`SKU ${pendingBlock?.id ?? ""} akan disembunyikan dari katalog publik dengan alasan: "${reason.trim() || "Moderasi internal"}".`}
        confirmLabel="Blokir Produk"
        destructive
        onCancel={() => setPendingBlock(null)}
        onConfirm={() => {
          const target = pendingBlock;
          setPendingBlock(null);
          if (target) void runAction(target.id, "BLOCKED");
        }}
      />
    </section>
  );
}
