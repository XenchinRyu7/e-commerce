import { useState } from "react";
import type { Product, Shop } from "../../domain/types";
import { formatIDR } from "../../utils/format";
import { Button, Select } from "../../components/ui/primitives";
import { EmptyState, LoadingRows, MetricStrip, PageHeader, Section, TableWrap } from "../../components/ui/ops";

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
  const [savingId, setSavingId] = useState("");

  const flashSaleCount = products.filter((p) => p.category.toLowerCase().includes("flash")).length;
  const officialShops = shops.filter((s) => s.tier === "OFFICIAL_STORE").length;
  const uniqueCategories = new Set(products.map((p) => p.category)).size;

  const apply = async (id: string, cat: string) => {
    setSavingId(id);
    try {
      await onUpdateCategory(id, cat);
    } finally {
      setSavingId("");
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Merchandising" />

      <MetricStrip
        items={[
          { label: "Total SKU", value: String(products.length) },
          { label: "Flash Sale", value: String(flashSaleCount) },
          { label: "Official Store", value: String(officialShops) },
          { label: "Kategori aktif", value: String(uniqueCategories) },
        ]}
      />

      <Section title="Kurasi katalog" count={products.length}>
        {loading && products.length === 0 ? (
          <LoadingRows rows={5} />
        ) : products.length === 0 ? (
          <EmptyState message="Belum ada produk" />
        ) : (
          <TableWrap>
            <table className="ops-table">
              <thead>
                <tr>
                  <th>SKU</th>
                  <th>Produk</th>
                  <th>Kategori</th>
                  <th className="num">Harga</th>
                  <th className="num">Stok</th>
                  <th className="num">Ubah kategori</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => {
                  const chosen = selectedCats[p.id] ?? p.category;
                  const dirty = chosen !== p.category;
                  return (
                    <tr key={p.id}>
                      <td className="id">{p.id}</td>
                      <td className="strong max-w-[240px] truncate">{p.name}</td>
                      <td className="text-ink-2">{p.category}</td>
                      <td className="num text-ink">{formatIDR(p.price_idr)}</td>
                      <td className="num">{p.stock}</td>
                      <td className="text-right">
                        <div className="inline-flex items-center gap-2">
                          <Select
                            aria-label={`Kategori ${p.name}`}
                            value={chosen}
                            onChange={(e) => setSelectedCats((prev) => ({ ...prev, [p.id]: e.target.value }))}
                            className="h-7 text-[12px]"
                          >
                            {Array.from(new Set([...PRESET_CATEGORIES, p.category])).map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </Select>
                          <Button
                            variant={dirty ? "primary" : "outline"}
                            compact
                            disabled={!dirty || savingId === p.id}
                            onClick={() => void apply(p.id, chosen)}
                          >
                            Terapkan
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </TableWrap>
        )}
      </Section>
    </div>
  );
}
