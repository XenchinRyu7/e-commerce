import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { BadgeCheck, Check, Heart, Plus, Star, Ticket } from "lucide-react";
import type { Product } from "../../domain/types";
import { formatIDR } from "../../utils/format";
import { getProductImage } from "../../utils/productImages";
import { Button } from "../../components/ui/primitives";

export interface StorefrontVoucher {
  code: string;
  title: string;
  subtitle: string;
  minSpend: number;
  discountIdr: number;
  kind: "subtotal" | "shipping";
}

export const STOREFRONT_VOUCHERS: StorefrontVoucher[] = [
  {
    code: "HEMAT50K",
    title: "Diskon Rp50 rb",
    subtitle: "Min. belanja Rp500 rb",
    minSpend: 500000,
    discountIdr: 50000,
    kind: "subtotal",
  },
  {
    code: "ONGKIR20K",
    title: "Potongan Ongkir Rp20 rb",
    subtitle: "Min. belanja Rp100 rb",
    minSpend: 100000,
    discountIdr: 20000,
    kind: "shipping",
  },
];

interface CatalogViewProps {
  products: Product[];
  loading: boolean;
  error: string;
  search: string;
  wishlist: string[];
  claimedVouchers: string[];
  onToggleWishlist: (productId: string) => void;
  onClaimVoucher: (code: string) => void;
  onRetry: () => void;
  onAddToCart: (product: Product) => void;
}

const SOLD_COUNTS: Record<string, string> = {
  prd_001: "240+ terjual",
  prd_002: "510+ terjual",
  prd_003: "180+ terjual",
  prd_004: "95+ terjual",
  prd_005: "130+ terjual",
  prd_006: "620+ terjual",
};

export function CatalogView({
  products,
  loading,
  error,
  search,
  wishlist,
  claimedVouchers,
  onToggleWishlist,
  onClaimVoucher,
  onRetry,
  onAddToCart,
}: CatalogViewProps) {
  const navigate = useNavigate();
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
    <section className="space-y-5">
      {/* Compact Claimable Voucher Strip */}
      <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
        {STOREFRONT_VOUCHERS.map((v) => {
          const claimed = claimedVouchers.includes(v.code);
          return (
            <div
              key={v.code}
              className="flex shrink-0 items-center justify-between gap-4 rounded-lg border border-[#E5E7EB] bg-white px-3.5 py-2.5"
            >
              <div className="flex items-center gap-2.5">
                <Ticket className="h-4 w-4 text-[#00AA5B] shrink-0" />
                <div>
                  <div className="text-xs font-bold text-[#111827]">{v.title}</div>
                  <div className="text-[11px] text-[#6B7280]">
                    {v.subtitle} · <span className="font-mono font-semibold text-[#374151]">{v.code}</span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onClaimVoucher(v.code)}
                className={`inline-flex h-7 shrink-0 items-center gap-1 rounded-md px-2.5 text-[11px] font-semibold transition-colors ${
                  claimed
                    ? "bg-[#EBFBF3] text-[#008A48]"
                    : "bg-[#111827] text-white hover:bg-[#374151]"
                }`}
              >
                {claimed && <Check className="h-3 w-3" />}
                <span>{claimed ? "Diklaim" : "Klaim"}</span>
              </button>
            </div>
          );
        })}
      </div>

      {/* Category & Sort Bar */}
      <div className="flex flex-col justify-between gap-2.5 border-b border-[#E5E7EB] pb-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0" role="group" aria-label="Filter kategori">
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                aria-pressed={active}
                className={`h-8 shrink-0 rounded-md px-3 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-[#111827] text-white"
                    : "border border-[#E5E7EB] bg-white text-[#374151] hover:border-[#9CA3AF]"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-3 sm:justify-end shrink-0">
          <span className="text-xs text-[#6B7280] tabular-nums">
            {search.trim() ? `${filtered.length} hasil untuk "${search.trim()}"` : `${filtered.length} produk`}
          </span>
          <select
            aria-label="Urutkan produk"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="h-8 rounded-md border border-[#D0D5DD] bg-white px-2.5 text-xs font-medium text-[#1F2937] focus:border-[#00AA5B] focus:outline-none"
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
        <div role="status" className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="overflow-hidden rounded-lg border border-[#E5E7EB] bg-white">
              <div className="aspect-square bg-[#F3F4F6]" />
              <div className="p-3 space-y-2">
                <div className="h-3.5 w-3/4 rounded bg-[#E5E7EB]" />
                <div className="h-4 w-1/2 rounded bg-[#E5E7EB]" />
                <div className="h-3 w-2/3 rounded bg-[#F3F4F6]" />
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && error && (
        <div className="rounded-lg border border-[#E5E7EB] bg-white p-8 text-center space-y-3">
          <p className="text-sm font-medium text-[#B91C1C]">{error}</p>
          <Button variant="outline" size="sm" onClick={onRetry}>
            Muat ulang katalog
          </Button>
        </div>
      )}

      {!loading && !error && filtered.length === 0 && (
        <div className="rounded-lg border border-[#E5E7EB] bg-white p-10 text-center space-y-1.5">
          <p className="text-sm font-semibold text-[#111827]">Produk tidak ditemukan</p>
          <p className="text-xs text-[#6B7280]">Coba kata kunci lain atau pilih kategori Semua.</p>
        </div>
      )}

      {/* Mobile-First 2-col -> Desktop 4-col Shopping Grid */}
      {!loading && !error && filtered.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
          {filtered.map((p) => {
            const wished = wishlist.includes(p.id);
            const imgSrc = getProductImage(p);
            const soldLabel = SOLD_COUNTS[p.id] ?? "80+ terjual";
            return (
              <article
                key={p.id}
                onClick={() => navigate(`/product/${p.id}`)}
                className="group flex cursor-pointer flex-col overflow-hidden rounded-lg border border-[#E5E7EB] bg-white transition-colors hover:border-[#9CA3AF]"
              >
                <div className="relative aspect-square overflow-hidden bg-[#F4F5F7]">
                  <img
                    src={imgSrc}
                    alt={p.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleWishlist(p.id);
                    }}
                    aria-label={wished ? "Hapus dari wishlist" : "Simpan ke wishlist"}
                    className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-[#4B5563] shadow-xs transition-colors hover:bg-white"
                  >
                    <Heart className={`h-3.5 w-3.5 ${wished ? "fill-[#E11D48] text-[#E11D48]" : ""}`} />
                  </button>
                  {p.stock <= 5 && p.stock > 0 && (
                    <span className="absolute left-2 top-2 rounded bg-[#FEF3C7] px-1.5 py-0.5 text-[10px] font-bold text-[#B45309]">
                      Sisa {p.stock}
                    </span>
                  )}
                  {p.stock <= 0 && (
                    <span className="absolute left-2 top-2 rounded bg-[#111827]/80 px-1.5 py-0.5 text-[10px] font-bold text-white">
                      Habis
                    </span>
                  )}
                </div>

                <div className="flex flex-1 flex-col justify-between p-3">
                  <div className="space-y-1">
                    <h2 className="text-xs sm:text-[13px] font-medium leading-snug text-[#111827] line-clamp-2">
                      {p.name}
                    </h2>
                    <div className="text-sm sm:text-base font-extrabold tabular-nums text-[#111827]">
                      {formatIDR(p.price_idr)}
                    </div>
                  </div>

                  <div className="mt-2.5 space-y-2">
                    <div className="space-y-0.5 text-[11px] text-[#6B7280]">
                      <div className="flex items-center gap-1 truncate">
                        <BadgeCheck className="h-3.5 w-3.5 text-[#00AA5B] shrink-0" />
                        <span className="truncate text-[#374151]">Jakarta Selatan</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Star className="h-3 w-3 fill-[#F59E0B] text-[#F59E0B] shrink-0" />
                        <span className="font-semibold text-[#374151]">4.9</span>
                        <span>· {soldLabel}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={p.stock <= 0}
                      onClick={(e) => {
                        e.stopPropagation();
                        onAddToCart(p);
                      }}
                      className="flex h-8 w-full items-center justify-center gap-1 rounded-md border border-[#00AA5B] bg-white text-xs font-semibold text-[#008A48] transition-colors hover:bg-[#EBFBF3] disabled:cursor-not-allowed disabled:border-[#D0D5DD] disabled:text-[#9CA3AF]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>{p.stock > 0 ? "Keranjang" : "Habis"}</span>
                    </button>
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
