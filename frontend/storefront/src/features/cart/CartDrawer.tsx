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
  onSelectCourier,
  onSelectPayment,
  onRemoveItem,
  onCheckout,
  onClose,
}: CartDrawerProps) {
  if (!open) return null;

  const rate = rates.find((r) => r.code === selectedCourier);
  const shippingCost = rate?.cost_idr ?? 18000;

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-zinc-950/30 backdrop-blur-[1px]">
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-4">
          <h2 className="text-sm font-semibold">Keranjang Belanja</h2>
          <button onClick={onClose} className="text-zinc-400 hover:text-zinc-700 cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {!cart || cart.items.length === 0 ? (
            <p className="py-12 text-center text-sm text-zinc-400">Keranjang masih kosong.</p>
          ) : (
            <>
              <div className="space-y-2.5">
                {cart.items.map((item) => (
                  <div
                    key={item.product_id}
                    className="flex items-center justify-between rounded-md border border-zinc-200 p-3"
                  >
                    <div>
                      <div className="text-sm font-medium text-zinc-900">{item.product_name}</div>
                      <div className="text-xs text-zinc-500 tabular-nums">
                        {formatIDR(item.price_idr)} × {item.quantity}
                      </div>
                    </div>
                    <button
                      onClick={() => onRemoveItem(item.product_id)}
                      className="text-zinc-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="space-y-2 border-t border-zinc-100 pt-4">
                <label className="text-xs font-medium text-zinc-700">Kurir Pengiriman</label>
                <div className="space-y-1.5">
                  {rates.map((r) => (
                    <label
                      key={r.code}
                      className={`flex items-center justify-between rounded-md border px-3 py-2 text-xs cursor-pointer ${
                        selectedCourier === r.code ? "border-emerald-600 bg-emerald-50/40" : "border-zinc-200"
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <input
                          type="radio"
                          name="courier"
                          checked={selectedCourier === r.code}
                          onChange={() => onSelectCourier(r.code)}
                        />
                        <span className="font-medium text-zinc-900">
                          {r.courier} {r.service}
                        </span>
                        <span className="text-zinc-400">({r.eta_days})</span>
                      </span>
                      <span className="font-medium tabular-nums">{formatIDR(r.cost_idr)}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="space-y-2 border-t border-zinc-100 pt-4">
                <label className="text-xs font-medium text-zinc-700">Metode Pembayaran</label>
                <div className="grid grid-cols-3 gap-2">
                  {["VA_BCA", "VA_MANDIRI", "QRIS"].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => onSelectPayment(m)}
                      className={`rounded-md border py-2 text-xs font-medium cursor-pointer ${
                        selectedPayment === m
                          ? "border-emerald-600 bg-emerald-600 text-white"
                          : "border-zinc-200 text-zinc-700 hover:bg-zinc-50"
                      }`}
                    >
                      {m.replace("_", " ")}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        {cart && cart.items.length > 0 && (
          <div className="border-t border-zinc-200 p-5 space-y-3 bg-zinc-50">
            <div className="space-y-1 text-xs">
              <div className="flex justify-between text-zinc-500">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatIDR(cart.total_idr)}</span>
              </div>
              <div className="flex justify-between text-zinc-500">
                <span>Ongkir ({rate?.courier ?? "JNE"})</span>
                <span className="tabular-nums">{formatIDR(shippingCost)}</span>
              </div>
              <div className="flex justify-between border-t border-zinc-200 pt-2 text-sm font-semibold text-zinc-950">
                <span>Total Tagihan</span>
                <span className="tabular-nums">{formatIDR(cart.total_idr + shippingCost)}</span>
              </div>
            </div>
            <Button className="w-full bg-emerald-600 text-white hover:bg-emerald-700" onClick={onCheckout}>
              Checkout & Buat Tagihan
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
