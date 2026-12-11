import { useMemo, useState } from "react";
import { BadgeCheck, Heart, Plus, Star } from "lucide-react";
import type { Product } from "../../domain/types";
import { formatIDR } from "../../utils/format";
import { getProductImage } from "../../utils/productImages";
import { Button } from "../../components/ui/primitives";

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
    <section className="space-y-8">
      {/* Editorial Photography Hero Banner — zero gradients, zero biscuit pills */}
      <div className="relative overflow-hidden rounded-2xl border border-[#E5E7EB] bg-[#F1F0EC]">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-center">
          <div className="p-6 sm:p-10 lg:col-span-5 space-y-4">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#008A48]">
              Nusantara Tech Official
            </p>
            <h1 className="text-2xl sm:text-3xl font-extrabold leading-[1.15] text-[#111827]">
              Perangkat kerja yang rapi, awet, dan siap kirim hari ini.
            </h1>
            <p className="text-sm leading-relaxed text-[#4B5563]">
              Semua pembelian dilindungi rekening bersama otomatis hingga paket Anda terima dalam kondisi baik.
            </p>
            <div className="pt-1 flex flex-wrap items-center gap-3">
              <a
                href="#katalog"
                className="inline-flex h-10 items-center justify-center rounded-lg bg-[#00AA5B] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#00924E]"
              >
                Lihat Koleksi
              </a>
              <span className="text-xs text-[#6B7280]">Pengiriman dari Jakarta Selatan · Garansi resmi</span>
            </div>
          </div>

          <div className="lg:col-span-7 h-56 sm:h-72 lg:h-80 overflow-hidden bg-[#E7E5DF]">
            <img
              src="/images/hero-workspace.jpg"
              alt="Setup meja kerja minimalis dengan keyboard mekanikal aluminum, charger GaN, dan desk mat"
              className="h-full w-full object-cover object-center"
            />
          </div>
        </div>
      </div>

      {/* Filter & Sort Strip */}
      <div id="katalog" className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0" role="group" aria-label="Filter kategori">
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                aria-pressed={active}
                className={`h-9 shrink-0 rounded-full px-4 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-[#111827] text-white"
                    : "border border-[#D0D5DD] bg-white text-[#374151] hover:border-[#9CA3AF]"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-3 sm:justify-end shrink-0">
          <span className="text-xs text-[#6B7280] tabular-nums">{filtered.length} produk</span>
          <select
            aria-label="Urutkan produk"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="h-9 rounded-lg border border-[#D0D5DD] bg-white px-3 text-xs font-medium text-[#1F2937] focus:border-[#00AA5B] focus:outline-none"
          >
            <option value="featured">Paling Sesuai</option>
            <option value="price_asc">Harga Terendah</option>
            <option value="price_desc">Harga Tertinggi</option>
            <option value="stock">Stok Terbanyak</option>
          </select>
        </div>
      </div>

      {/* Loading Skeletons */}
      {loading && (
        <div role="status" className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="overflow-hidden rounded-xl border border-[#E5E7EB] bg-white">
              <div className="aspect-[4/3] bg-[#F3F4F6]" />
              <div className="p-4 space-y-2.5">
                <div className="h-4 w-3/4 rounded bg-[#E5E7EB]" />
                <div className="h-5 w-1/3 rounded bg-[#E5E7EB]" />
                <div className="h-3 w-1/2 rounded bg-[#F3F4F6]" />
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && error && (
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-8 text-center space-y-3">
          <p className="text-sm font-medium text-[#B91C1C]">{error}</p>
          <Button variant="outline" size="sm" onClick={onRetry}>
            Muat ulang katalog
          </Button>
        </div>
      )}

      {!loading && !error && filtered.length === 0 && (
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-12 text-center space-y-1.5">
          <p className="text-sm font-semibold text-[#111827]">Produk tidak ditemukan</p>
          <p className="text-xs text-[#6B7280]">Coba kata kunci lain atau pilih kategori Semua.</p>
        </div>
      )}

      {/* Photography-First Marketplace Grid */}
      {!loading && !error && filtered.length > 0 && (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((p) => {
            const wished = wishlist.includes(p.id);
            const imgSrc = getProductImage(p);
            return (
              <article
                key={p.id}
                className="group flex flex-col overflow-hidden rounded-xl border border-[#E5E7EB] bg-white transition-all duration-200 hover:border-[#D0D5DD] hover:shadow-[0_8px_24px_rgba(16,24,40,0.08)]"
              >
                {/* Product Photograph */}
                <div className="relative aspect-[4/3] overflow-hidden bg-[#F4F5F7]">
                  <img
                    src={imgSrc}
                    alt={p.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <button
                    type="button"
                    onClick={() => onToggleWishlist(p.id)}
                    aria-label={wished ? "Hapus dari wishlist" : "Simpan ke wishlist"}
                    className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-[#4B5563] shadow-xs backdrop-blur-xs transition-colors hover:bg-white"
                  >
                    <Heart className={`h-4 w-4 ${wished ? "fill-[#E11D48] text-[#E11D48]" : ""}`} />
                  </button>
                  {p.stock <= 5 && (
                    <span className="absolute left-3 top-3 rounded bg-[#FEF3C7] px-2 py-0.5 text-[11px] font-semibold text-[#B45309]">
                      Sisa {p.stock}
                    </span>
                  )}
                </div>

                {/* Product Metadata */}
                <div className="flex flex-1 flex-col justify-between p-4">
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-medium text-[#6B7280]">{p.category}</div>
                    <h2 className="text-sm font-semibold leading-snug text-[#111827] line-clamp-2">{p.name}</h2>
                    <div className="pt-0.5 text-lg font-extrabold tabular-nums text-[#111827]">
                      {formatIDR(p.price_idr)}
                    </div>
                  </div>

                  <div className="mt-4 space-y-3">
                    <div className="flex items-center justify-between text-[11px] text-[#6B7280]">
                      <span className="inline-flex items-center gap-1 truncate">
                        <BadgeCheck className="h-3.5 w-3.5 text-[#00AA5B] shrink-0" />
                        <span className="truncate font-medium text-[#374151]">Nusantara Tech</span>
                      </span>
                      <span className="inline-flex items-center gap-1 shrink-0">
                        <Star className="h-3 w-3 fill-[#F59E0B] text-[#F59E0B]" />
                        <span className="font-semibold text-[#374151]">4.9</span>
                        <span>· 120+ terjual</span>
                      </span>
                    </div>

                    <Button
                      size="sm"
                      variant="primary"
                      disabled={p.stock <= 0}
                      onClick={() => onAddToCart(p)}
                      className="w-full"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>{p.stock > 0 ? "Keranjang" : "Stok Habis"}</span>
                    </Button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
