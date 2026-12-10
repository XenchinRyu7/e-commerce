import type { Order, Shipment } from "../../domain/types";
import { formatIDR } from "../../utils/format";
import { Badge, Button, Card } from "../../components/ui/primitives";

interface MitraOrdersTabProps {
  orders: Order[];
  shipments: Shipment[];
  onDispatch: (orderId: string) => Promise<void>;
  onMarkDelivered: (orderId: string) => Promise<void>;
}

export function MitraOrdersTab({ orders, shipments, onDispatch, onMarkDelivered }: MitraOrdersTabProps) {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-base font-bold text-stone-950">Pesanan Masuk Toko</h2>
        <p className="text-xs text-stone-600">Atur pengiriman, cetak nomor resi AWB, dan pantau pemenuhan pesanan.</p>
      </div>

      {orders.length === 0 ? (
        <Card className="p-8 text-center text-xs text-stone-600">
          Belum ada pesanan masuk untuk produk toko Anda.
        </Card>
      ) : (
        <div className="space-y-3">
          {orders.map((o) => {
            const ship = shipments.find((s) => s.order_id === o.id);
            return (
              <Card key={o.id} className="p-4">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-stone-900">{o.id}</span>
                      <Badge variant={o.status === "PENDING_PAYMENT" ? "warning" : "success"}>{o.status}</Badge>
                    </div>
                    <div className="text-sm font-bold text-stone-950">
                      {o.product_name} (x{o.quantity})
                    </div>
                    <div className="text-xs text-stone-600 tabular-nums">
                      Pembeli: <span className="font-mono">{o.buyer_id}</span> | Nilai: <strong>{formatIDR(o.total_price_idr)}</strong>
                    </div>
                    {ship && (
                      <div className="text-xs font-semibold text-emerald-800">
                        Kurir {ship.courier} | AWB <span className="font-mono">{ship.awb_number}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {o.status === "PROCESSING" && !ship && (
                      <Button size="sm" onClick={() => void onDispatch(o.id)}>
                        Kirim dan Cetak Resi
                      </Button>
                    )}
                    {o.status === "SHIPPED" && (
                      <Button size="sm" variant="outline" onClick={() => void onMarkDelivered(o.id)}>
                        Konfirmasi Tiba
                      </Button>
                    )}
                    {o.status === "PENDING_PAYMENT" && (
                      <span className="text-xs text-stone-600">Menunggu pembayaran pembeli</span>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
