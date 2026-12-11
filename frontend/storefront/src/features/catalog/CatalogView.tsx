import { useMemo, useState } from "react";
import { CheckCircle2, Heart, ShieldCheck, Sparkles, Star, Truck } from "lucide-react";
import type { Product } from "../../domain/types";
import { formatIDR } from "../../utils/format";
import { Badge, Button, Card } from "../../components/ui/primitives";

interface CatalogViewProps {
  products: Product[];
  loading: boolean;
  error: string;
  search: string;
  wishlist: string[];
  onToggleWishlist: (productId: string) => void;
  onRetry: () => void;
  onAddToCart: (product: Product) => void;
}

export function CatalogView({
  products,
  loading,
  error,
  search,
  wishlist,
  onToggleWishlist,
  onRetry,
  onAddToCart,
}: CatalogViewProps) {
  const [selectedCategory, setSelectedCategory] = useState("Semua");
  const [sortBy, setSortBy] = useState<"featured" | "price_asc" | "price_desc" | "stock">("featured");

  const categories = useMemo(
    () => ["Semua", ...Array.from(new Set(products.map((p) => p.category)))],
    [products]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = products.filter((p) => {
      const okCat = selectedCategory === "Semua" || p.category === selectedCategory;
      const okQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q);
      return okCat && okQuery;
    });

    if (sortBy === "price_asc") return [...list].sort((a, b) => a.price_idr - b.price_idr);
    if (sortBy === "price_desc") return [...list].sort((a, b) => b.price_idr - a.price_idr);
    if (sortBy === "stock") return [...list].sort((a, b) => b.stock - a.stock);
    return list;
  }, [products, selectedCategory, search, sortBy]);

  return (
    <section className="space-y-6">
      {/* Marketplace Hero Banner */}
      <div className="overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-800 via-emerald-700 to-teal-700 p-6 sm:p-8 text-white shadow-sm">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-xl space-y-2.5">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Official Store &amp; Harbolnas 12.12</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Belanja Produk Teknologi &amp; Workspace Terkurasi
            </h1>
            <p className="text-xs sm:text-sm text-emerald-50/90 leading-relaxed">
              Setiap transaksi dilindungi rekening bersama (Escrow) otomatis hingga barang tiba sesuai pesanan.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-2.5 sm:gap-3 text-center">
            <div className="rounded-xl bg-white/10 p-3 backdrop-blur-xs">
              <ShieldCheck className="mx-auto h-5 w-5 text-emerald-200" />
              <div className="mt-1.5 text-[11px] font-bold">Escrow Aman</div>
            </div>
            <div className="rounded-xl bg-white/10 p-3 backdrop-blur-xs">
              <CheckCircle2 className="mx-auto h-5 w-5 text-emerald-200" />
              <div className="mt-1.5 text-[11px] font-bold">100% Ori</div>
            </div>
            <div className="rounded-xl bg-white/10 p-3 backdrop-blur-xs">
              <Truck className="mx-auto h-5 w-5 text-emerald-200" />
              <div className="mt-1.5 text-[11px] font-bold">Kirim Cepat</div>
            </div>
          </div>
        </div>
      </div>

      {/* Category Filter + Sort Bar */}
      <div className="flex flex-col justify-between gap-3 border-b border-stone-200 pb-4 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter kategori">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              aria-pressed={selectedCategory === cat}
              className={`min-h-9 rounded-full px-3.5 text-xs font-semibold transition-colors cursor-pointer ${
                selectedCategory === cat
                  ? "bg-emerald-700 text-white"
                  : "border border-stone-200 bg-white text-stone-700 hover:bg-stone-100"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between gap-3 sm:justify-end">
          <span className="text-xs text-stone-500">{filtered.length} produk</span>
          <select
            aria-label="Urutkan produk"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="min-h-9 rounded-lg border border-stone-200 bg-white px-3 text-xs font-medium text-stone-700"
          >
            <option value="featured">Urutkan: Rekomendasi</option>
            <option value="price_asc">Harga Terendah</option>
            <option value="price_desc">Harga Tertinggi</option>
            <option value="stock">Stok Terbanyak</option>
          </select>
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
          {filtered.map((p) => {
            const wished = wishlist.includes(p.id);
            return (
              <Card key={p.id} className="flex flex-col justify-between overflow-hidden transition-all hover:border-emerald-300 hover:shadow-sm">
                <div className="p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="success">Official Store</Badge>
                      <span className="rounded-md bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-600">
                        {p.category}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleWishlist(p.id)}
                      aria-label={wished ? "Hapus dari wishlist" : "Simpan ke wishlist"}
                      className="rounded-lg p-1.5 hover:bg-stone-100 cursor-pointer"
                    >
                      <Heart
                        className={`h-4 w-4 ${wished ? "fill-rose-600 text-rose-600" : "text-stone-400"}`}
                      />
                    </button>
                  </div>

                  <div>
                    <h2 className="text-base font-bold tracking-tight text-stone-950">{p.name}</h2>
                    <p className="mt-1 text-xs leading-relaxed text-stone-600 line-clamp-2">{p.description}</p>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-stone-500">
                    <span className="inline-flex items-center gap-1 font-semibold text-stone-700">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      4.9 <span className="font-normal text-stone-400">· Terjual 120+</span>
                    </span>
                    <Badge variant={p.stock > 5 ? "neutral" : "warning"}>Stok {p.stock}</Badge>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 border-t border-stone-100 bg-stone-50/60 px-5 py-3.5">
                  <div>
                    <span className="block text-[10px] font-medium text-stone-500">Jakarta Selatan</span>
                    <span className="text-base font-extrabold tabular-nums text-stone-950">{formatIDR(p.price_idr)}</span>
                  </div>
                  <Button size="sm" disabled={p.stock <= 0} onClick={() => onAddToCart(p)}>
                    + Keranjang
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </section>
  );
}
