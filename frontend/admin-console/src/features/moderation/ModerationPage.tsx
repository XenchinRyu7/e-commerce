import { useMemo, useState } from "react";
import type { Product, StaffRole } from "../../domain/types";
import { formatIDR } from "../../utils/format";
import { Button, Input, Panel, StatusTag } from "../../components/ui/primitives";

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
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-lg font-bold tracking-tight text-slate-950">Trust & Safety: Moderasi Katalog</h1>
          <p className="text-xs text-slate-600">
            Menampilkan seluruh produk (termasuk yang diblokir) melalui GET /internal/v1/products.
          </p>
        </div>
        {!canModerate && (
          <StatusTag tone="amber">Read-only untuk peran {role}</StatusTag>
        )}
      </div>

      <Panel className="p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div>
            <label htmlFor="mod-search" className="mb-1 block text-xs font-semibold text-slate-700">
              Cari ID / Nama / Mitra
            </label>
            <Input
              id="mod-search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Contoh: prd_001"
            />
          </div>

          <div>
            <label htmlFor="mod-reason" className="mb-1 block text-xs font-semibold text-slate-700">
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
            <span className="mb-1 block text-xs font-semibold text-slate-700">Filter Status</span>
            <div className="flex gap-1.5">
              {(["ALL", "ACTIVE", "BLOCKED"] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  aria-pressed={statusFilter === st}
                  onClick={() => setStatusFilter(st)}
                  className={`min-h-11 sm:min-h-9 flex-1 rounded-md border text-xs font-medium ${
                    statusFilter === st
                      ? "border-slate-900 bg-slate-900 text-white"
                      : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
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
          <div role="status" className="p-6 text-center text-xs text-slate-600">
            Memuat data katalog...
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-600">Tidak ada produk yang cocok dengan filter.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] text-slate-600">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Product ID</th>
                  <th className="px-4 py-2.5 font-semibold">Nama Produk</th>
                  <th className="px-4 py-2.5 font-semibold">Mitra</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Harga</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Stok</th>
                  <th className="px-4 py-2.5 font-semibold">Status</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Tindakan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5 font-mono text-slate-700">{p.id}</td>
                    <td className="px-4 py-2.5 font-medium text-slate-950">{p.name}</td>
                    <td className="px-4 py-2.5 font-mono text-slate-600">{p.merchant_id}</td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-900">
                      {formatIDR(p.price_idr)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-700">{p.stock}</td>
                    <td className="px-4 py-2.5">
                      <StatusTag tone={p.status === "ACTIVE" ? "blue" : "red"}>{p.status}</StatusTag>
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      {p.status === "ACTIVE" ? (
                        <Button
                          variant="danger"
                          compact
                          disabled={!canModerate || busyId === p.id}
                          onClick={() => void runAction(p.id, "BLOCKED")}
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
    </section>
  );
}
