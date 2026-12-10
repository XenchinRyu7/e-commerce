import { useEffect } from "react";
import { Trash2, X } from "lucide-react";
import type { Cart, ShippingRate } from "../../domain/types";
import { formatIDR } from "../../utils/format";
import { Button } from "../../components/ui/primitives";

interface CartDrawerProps {
  open: boolean;
  cart: Cart | null;
  rates: ShippingRate[];
  selectedCourier: string;
  selectedPayment: string;
  submitting: boolean;
  onSelectCourier: (code: string) => void;
  onSelectPayment: (method: string) => void;
  onRemoveItem: (productId: string) => void;
  onCheckout: () => void;
  onClose: () => void;
}

export function CartDrawer({
  open,
  cart,
  rates,
  selectedCourier,
  selectedPayment,
  submitting,
  onSelectCourier,
  onSelectPayment,
  onRemoveItem,
  onCheckout,
  onClose,
}: CartDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const rate = rates.find((r) => r.code === selectedCourier);
  const shippingCost = rate?.cost_idr ?? 18000;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-drawer-title"
      className="fixed inset-0 z-40 flex justify-end bg-stone-950/40"
    >
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
          <h2 id="cart-drawer-title" className="text-base font-bold text-stone-950">
            Keranjang Belanja
          </h2>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Tutup keranjang">
            <X aria-hidden="true" className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {!cart || cart.items.length === 0 ? (
            <div className="py-16 text-center space-y-1.5">
              <p className="text-sm font-semibold text-stone-800">Keranjang masih kosong</p>
              <p className="text-xs text-stone-600">Pilih produk dari katalog untuk mulai berbelanja.</p>
            </div>
          ) : (
            <>
              <ul className="space-y-2.5">
                {cart.items.map((item) => (
                  <li
                    key={item.product_id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-stone-200 p-3"
                  >
                    <div>
                      <div className="text-sm font-semibold text-stone-900">{item.product_name}</div>
                      <div className="text-xs text-stone-600 tabular-nums">
                        {formatIDR(item.price_idr)} x {item.quantity}
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => onRemoveItem(item.product_id)}
                      aria-label={`Hapus ${item.product_name} dari keranjang`}
                    >
                      <Trash2 aria-hidden="true" className="h-4 w-4 text-red-700" />
                    </Button>
                  </li>
                ))}
              </ul>

              <fieldset className="space-y-2 border-t border-stone-200 pt-4">
                <legend className="text-xs font-semibold text-stone-700">Kurir Pengiriman</legend>
                <div className="space-y-2">
                  {rates.map((r) => (
                    <label
                      key={r.code}
                      className={`flex min-h-11 items-center justify-between rounded-lg border px-3 py-2 text-xs ${
                        selectedCourier === r.code
                          ? "border-emerald-700 bg-emerald-50/50"
                          : "border-stone-200 hover:bg-stone-50"
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <input
                          type="radio"
                          name="courier"
                          checked={selectedCourier === r.code}
                          onChange={() => onSelectCourier(r.code)}
                        />
                        <span className="font-semibold text-stone-900">
                          {r.courier} {r.service}
                        </span>
                        <span className="text-stone-600">({r.eta_days})</span>
                      </span>
                      <span className="font-semibold tabular-nums text-stone-900">{formatIDR(r.cost_idr)}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <fieldset className="space-y-2 border-t border-stone-200 pt-4">
                <legend className="text-xs font-semibold text-stone-700">Metode Pembayaran</legend>
                <div className="grid grid-cols-3 gap-2">
                  {["VA_BCA", "VA_MANDIRI", "QRIS"].map((m) => (
                    <button
                      key={m}
                      type="button"
                      aria-pressed={selectedPayment === m}
                      onClick={() => onSelectPayment(m)}
                      className={`min-h-11 rounded-lg border text-xs font-semibold transition-colors ${
                        selectedPayment === m
                          ? "border-emerald-700 bg-emerald-700 text-white"
                          : "border-stone-300 bg-white text-stone-800 hover:bg-stone-100"
                      }`}
                    >
                      {m.replace("_", " ")}
                    </button>
                  ))}
                </div>
              </fieldset>
            </>
          )}
        </div>

        {cart && cart.items.length > 0 && (
          <div className="border-t border-stone-200 bg-stone-50 p-5 space-y-3">
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-stone-600">
                <span>Subtotal produk</span>
                <span className="tabular-nums font-medium">{formatIDR(cart.total_idr)}</span>
              </div>
              <div className="flex justify-between text-stone-600">
                <span>Ongkos kirim ({rate?.courier ?? "JNE"})</span>
                <span className="tabular-nums font-medium">{formatIDR(shippingCost)}</span>
              </div>
              <div className="flex justify-between border-t border-stone-200 pt-2.5 text-sm font-bold text-stone-950">
                <span>Total Tagihan</span>
                <span className="tabular-nums">{formatIDR(cart.total_idr + shippingCost)}</span>
              </div>
            </div>
            <Button className="w-full" disabled={submitting} onClick={onCheckout}>
              {submitting ? "Membuat pesanan..." : "Checkout dan Buat Tagihan"}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
