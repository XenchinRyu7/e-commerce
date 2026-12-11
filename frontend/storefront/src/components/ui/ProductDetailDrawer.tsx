import { useState } from "react";
import { BadgeCheck, Heart, Minus, Plus, Star, X } from "lucide-react";
import type { Product } from "../../domain/types";
import { formatIDR } from "../../utils/format";
import { getProductImage } from "../../utils/productImages";
import { Button } from "./primitives";

interface ProductDetailDrawerProps {
  product: Product | null;
  wished: boolean;
  onClose: () => void;
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (product: Product, quantity: number) => void;
}

const SAMPLE_REVIEWS = [
  { buyer: "Hendra G.", rating: 5, date: "09 Des 2026", text: "Build quality solid, packing bubble wrap tebal, pengiriman cepat sampai Jakarta." },
  { buyer: "Citra L.", rating: 5, date: "06 Des 2026", text: "Barang original sesuai foto, langsung dipakai kerja nyaman." },
];

export function ProductDetailDrawer({
  product,
  wished,
  onClose,
  onToggleWishlist,
  onAddToCart,
}: ProductDetailDrawerProps) {
  const [qty, setQty] = useState(1);

  if (!product) return null;

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex justify-end bg-[#111827]/40">
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E5E7EB] px-5 py-3.5">
          <span className="text-xs font-bold text-[#111827]">Detail Produk</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#4B5563] hover:bg-[#F3F4F6]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          <div className="aspect-[4/3] bg-[#F4F5F7] overflow-hidden">
            <img src={getProductImage(product)} alt={product.name} className="h-full w-full object-cover" />
          </div>

          <div className="p-5 space-y-5">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#6B7280]">{product.category}</span>
                <button
                  type="button"
                  onClick={() => onToggleWishlist(product.id)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#4B5563] hover:text-[#111827]"
                >
                  <Heart className={`h-4 w-4 ${wished ? "fill-[#E11D48] text-[#E11D48]" : ""}`} />
                  <span>{wished ? "Tersimpan" : "Wishlist"}</span>
                </button>
              </div>
              <h2 className="text-lg font-bold leading-snug text-[#111827]">{product.name}</h2>
              <div className="text-2xl font-extrabold tabular-nums text-[#111827]">
                {formatIDR(product.price_idr)}
              </div>
              <div className="flex items-center gap-3 text-xs text-[#6B7280] pt-1">
                <span className="inline-flex items-center gap-1 font-semibold text-[#111827]">
                  <Star className="h-3.5 w-3.5 fill-[#F59E0B] text-[#F59E0B]" /> 4.9
                </span>
                <span>·</span>
                <span>Terjual 120+</span>
                <span>·</span>
                <span>Stok {product.stock}</span>
              </div>
            </div>

            <div className="flex items-center justify-between border-y border-[#F3F4F6] py-3 text-xs">
              <div className="flex items-center gap-2">
                <BadgeCheck className="h-4 w-4 text-[#00AA5B]" />
                <div>
                  <div className="font-bold text-[#111827]">Nusantara Tech Official</div>
                  <div className="text-[11px] text-[#6B7280]">Jakarta Selatan · Proses ±2 jam</div>
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <h3 className="text-xs font-bold text-[#111827]">Deskripsi</h3>
              <p className="text-xs leading-relaxed text-[#4B5563]">{product.description}</p>
            </div>

            <div className="space-y-3 border-t border-[#F3F4F6] pt-4">
              <h3 className="text-xs font-bold text-[#111827]">Ulasan Pembeli ({SAMPLE_REVIEWS.length})</h3>
              <div className="space-y-3">
                {SAMPLE_REVIEWS.map((r, i) => (
                  <div key={i} className="space-y-1 border-b border-[#F3F4F6] pb-3 last:border-b-0 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#111827]">{r.buyer}</span>
                      <span className="text-[11px] text-[#9CA3AF]">{r.date}</span>
                    </div>
                    <div className="flex items-center gap-0.5 text-[#F59E0B]">
                      {Array.from({ length: r.rating }).map((_, idx) => (
                        <Star key={idx} className="h-3 w-3 fill-current" />
                      ))}
                    </div>
                    <p className="text-[#4B5563]">{r.text}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Sticky Purchase Footer */}
        <div className="border-t border-[#E5E7EB] bg-white p-4 flex items-center gap-3">
          <div className="flex items-center rounded-lg border border-[#D0D5DD]">
            <button
              type="button"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              className="flex h-9 w-9 items-center justify-center text-[#4B5563] hover:bg-[#F3F4F6]"
              aria-label="Kurangi jumlah"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="w-8 text-center text-xs font-bold tabular-nums">{qty}</span>
            <button
              type="button"
              onClick={() => setQty((q) => Math.min(product.stock, q + 1))}
              className="flex h-9 w-9 items-center justify-center text-[#4B5563] hover:bg-[#F3F4F6]"
              aria-label="Tambah jumlah"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>

          <Button
            disabled={product.stock <= 0}
            onClick={() => {
              onAddToCart(product, qty);
              setQty(1);
              onClose();
            }}
            className="flex-1"
          >
            + Keranjang · {formatIDR(product.price_idr * qty)}
          </Button>
        </div>
      </div>
    </div>
  );
}
