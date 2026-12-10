import { useMemo, useState } from "react";
import type { Product } from "../../domain/types";
import { formatIDR } from "../../utils/format";
import { Badge, Button, Card } from "../../components/ui/primitives";

interface CatalogViewProps {
  products: Product[];
  loading: boolean;
  error: string;
  search: string;
  onRetry: () => void;
  onAddToCart: (product: Product) => void;
}

export function CatalogView({ products, loading, error, search, onRetry, onAddToCart }: CatalogViewProps) {
  const [selectedCategory, setSelectedCategory] = useState("Semua");

  const categories = useMemo(
    () => ["Semua", ...Array.from(new Set(products.map((p) => p.category)))],
    [products]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const okCat = selectedCategory === "Semua" || p.category === selectedCategory;
      const okQuery = !q || p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q);
      return okCat && okQuery;
    });
  }, [products, selectedCategory, search]);

  return (
    <section className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-stone-200 pb-5 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-950">Katalog Produk</h1>
          <p className="mt-1 text-sm text-stone-600">
            Menampilkan {filtered.length} produk aktif dari mitra terverifikasi.
          </p>
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter kategori">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              aria-pressed={selectedCategory === cat}
              className={`min-h-11 sm:min-h-9 rounded-lg px-3.5 text-xs font-semibold transition-colors ${
                selectedCategory === cat
                  ? "bg-emerald-700 text-white"
                  : "border border-stone-300 bg-white text-stone-700 hover:bg-stone-100"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {loading && (
        <div role="status" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <Card key={n} className="p-5 space-y-3">
              <div className="h-4 w-24 rounded bg-stone-200" />
              <div className="h-5 w-3/4 rounded bg-stone-200" />
              <div className="h-10 w-full rounded bg-stone-100" />
              <div className="h-9 w-full rounded bg-stone-100" />
            </Card>
          ))}
        </div>
      )}

      {!loading && error && (
        <Card className="p-6 text-center space-y-3">
          <p className="text-sm font-medium text-red-800">{error}</p>
          <Button variant="outline" size="sm" onClick={onRetry}>
            Muat ulang katalog
          </Button>
        </Card>
      )}

      {!loading && !error && filtered.length === 0 && (
        <Card className="p-10 text-center space-y-2">
          <p className="text-sm font-semibold text-stone-800">Produk tidak ditemukan</p>
          <p className="text-xs text-stone-600">Coba kata kunci lain atau ubah filter kategori.</p>
        </Card>
      )}

      {!loading && !error && filtered.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((p) => (
            <Card key={p.id} className="flex flex-col justify-between p-5 transition-colors hover:border-stone-400">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-stone-600">{p.category}</span>
                  <Badge variant={p.stock > 5 ? "success" : "warning"}>Stok {p.stock}</Badge>
                </div>
                <h2 className="mt-2.5 text-base font-bold tracking-tight text-stone-950">{p.name}</h2>
                <p className="mt-1.5 text-xs leading-relaxed text-stone-600">{p.description}</p>
              </div>

              <div className="mt-6 flex items-end justify-between gap-3 border-t border-stone-100 pt-4">
                <div>
                  <span className="block text-[11px] font-medium text-stone-500">Harga satuan</span>
                  <span className="text-lg font-bold tabular-nums text-stone-950">{formatIDR(p.price_idr)}</span>
                </div>
                <Button size="sm" disabled={p.stock <= 0} onClick={() => onAddToCart(p)}>
                  Tambah ke Keranjang
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}
