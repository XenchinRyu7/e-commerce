import { useState } from "react";
import type { Product, Shop } from "../../domain/types";
import { Button, Panel, StatusTag } from "../../components/ui/primitives";
import { formatIDR } from "../../utils/format";

interface MerchandisingPageProps {
  products: Product[];
  shops: Shop[];
  loading: boolean;
  onUpdateCategory: (productId: string, category: string) => Promise<void>;
}

const PRESET_CATEGORIES = [
  "Flash Sale 12.12",
  "Homepage Featured",
  "Electronics",
  "Accessories",
  "Workspace",
];

export function MerchandisingPage({ products, shops, loading, onUpdateCategory }: MerchandisingPageProps) {
  const [selectedCats, setSelectedCats] = useState<Record<string, string>>({});

  const flashSaleCount = products.filter((p) => p.category.toLowerCase().includes("flash")).length;
  const officialShops = shops.filter((s) => s.tier === "OFFICIAL_STORE").length;

  return (
    <section className="space-y-5">
      <h1 className="text-lg font-bold tracking-tight text-[#101828]">Merchandising</h1>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Panel className="p-4">
          <div className="text-[11px] font-semibold uppercase text-slate-500">Produk</div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-slate-950">{products.length}</div>
        </Panel>
        <Panel className="p-4">
          <div className="text-[11px] font-semibold uppercase text-slate-500">Flash Sale</div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-indigo-700">{flashSaleCount}</div>
        </Panel>
        <Panel className="p-4">
          <div className="text-[11px] font-semibold uppercase text-slate-500">Official Store</div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-slate-950">{officialShops}</div>
        </Panel>
        <Panel className="p-4">
          <div className="text-[11px] font-semibold uppercase text-slate-500">Campaign</div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-emerald-700">12.12</div>
        </Panel>
      </div>

      <Panel className="overflow-hidden">
        <div className="border-b border-slate-200 px-4 py-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">Kategori &amp; Promo Produk</h2>
        </div>
        {loading ? (
          <div className="p-6 text-center text-xs text-slate-500">Memuat katalog merchandising...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] text-slate-600">
                <tr>
                  <th className="px-4 py-2.5">SKU</th>
                  <th className="px-4 py-2.5">Produk</th>
                  <th className="px-4 py-2.5">Kategori Saat Ini</th>
                  <th className="px-4 py-2.5">Harga</th>
                  <th className="px-4 py-2.5 text-right">Ubah Kurasi / Promo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.map((p) => {
                  const chosen = selectedCats[p.id] ?? p.category;
                  return (
                    <tr key={p.id}>
                      <td className="px-4 py-2.5 font-mono text-slate-700">{p.id}</td>
                      <td className="px-4 py-2.5 font-medium text-slate-950">{p.name}</td>
                      <td className="px-4 py-2.5"><StatusTag tone="blue">{p.category}</StatusTag></td>
                      <td className="px-4 py-2.5 font-mono">{formatIDR(p.price_idr)}</td>
                      <td className="px-4 py-2.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <select
                            value={chosen}
                            onChange={(e) => setSelectedCats((prev) => ({ ...prev, [p.id]: e.target.value }))}
                            className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs"
                          >
                            {Array.from(new Set([...PRESET_CATEGORIES, p.category])).map((c) => (
                              <option key={c} value={c}>{c}</option>
                            ))}
                          </select>
                          <Button compact onClick={() => void onUpdateCategory(p.id, chosen)}>
                            Terapkan
                          </Button>
                        </div>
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
