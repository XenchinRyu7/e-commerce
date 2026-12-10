import type { Order, Payment, Shipment } from "../../domain/types";
import { formatIDR } from "../../utils/format";
import { Badge, Button, Card } from "../../components/ui/primitives";

interface OrdersViewProps {
  orders: Order[];
  payments: Payment[];
  shipments: Shipment[];
  loading: boolean;
  error: string;
  onRetry: () => void;
  onConfirmPayment: (paymentId: string) => void;
  onDispatchShipment: (orderId: string) => void;
}

const statusVariant = (status: Order["status"]) => {
  if (status === "COMPLETED" || status === "DELIVERED" || status === "SHIPPED") return "success" as const;
  if (status === "PROCESSING") return "neutral" as const;
  if (status === "PENDING_PAYMENT") return "warning" as const;
  return "destructive" as const;
};

export function OrdersView({
  orders,
  payments,
  shipments,
  loading,
  error,
  onRetry,
  onConfirmPayment,
  onDispatchShipment,
}: OrdersViewProps) {
  return (
    <section className="space-y-6">
      <div className="border-b border-stone-200 pb-5">
        <h1 className="text-2xl font-bold tracking-tight text-stone-950">Pesanan Saya</h1>
        <p className="mt-1 text-sm text-stone-600">
          Pantau status pembayaran rekening bersama, nomor resi, dan pengiriman paket Anda.
        </p>
      </div>

      {loading && (
        <div role="status" className="space-y-3">
          {[1, 2].map((n) => (
            <Card key={n} className="p-5 space-y-2">
              <div className="h-4 w-40 rounded bg-stone-200" />
              <div className="h-5 w-64 rounded bg-stone-100" />
            </Card>
          ))}
        </div>
      )}

      {!loading && error && (
        <Card className="p-6 text-center space-y-3">
          <p className="text-sm font-medium text-red-800">{error}</p>
          <Button variant="outline" size="sm" onClick={onRetry}>
            Muat ulang pesanan
          </Button>
        </Card>
      )}

      {!loading && !error && orders.length === 0 && (
        <Card className="p-10 text-center space-y-1.5">
          <p className="text-sm font-semibold text-stone-800">Belum ada pesanan</p>
          <p className="text-xs text-stone-600">Tambahkan produk ke keranjang untuk membuat pesanan pertama Anda.</p>
        </Card>
      )}

      {!loading && !error && orders.length > 0 && (
        <div className="space-y-3">
          {orders.map((o) => {
            const pay = payments.find((p) => p.order_id === o.id);
            const ship = shipments.find((s) => s.order_id === o.id);
            return (
              <Card key={o.id} className="p-5">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-stone-900">{o.id}</span>
                      <Badge variant={statusVariant(o.status)}>{o.status}</Badge>
                      {pay?.escrow_status === "HELD_IN_ESCROW" && <Badge variant="success">Escrow Aktif</Badge>}
                    </div>
                    <h2 className="text-sm font-bold text-stone-950">
                      {o.product_name} (x{o.quantity})
                    </h2>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-stone-600 tabular-nums">
                      <span>
                        Total: <strong className="text-stone-950">{formatIDR(pay?.amount_idr ?? o.total_price_idr)}</strong>
                      </span>
                      {pay && (
                        <span>
                          {pay.method}: <code className="font-mono font-medium text-stone-800">{pay.virtual_number}</code>
                        </span>
                      )}
                    </div>
                    {ship && (
                      <p className="text-xs font-medium text-emerald-800">
                        Kurir {ship.courier} | Resi <span className="font-mono font-bold">{ship.awb_number}</span> ({ship.status})
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {o.status === "PENDING_PAYMENT" && pay && (
                      <Button size="sm" onClick={() => onConfirmPayment(pay.id)}>
                        Bayar via {pay.method.replace("_", " ")}
                      </Button>
                    )}
                    {o.status === "PROCESSING" && !ship && (
                      <Button size="sm" variant="outline" onClick={() => onDispatchShipment(o.id)}>
                        Request Pickup Kurir
                      </Button>
                    )}
                    {o.status === "SHIPPED" && (
                      <span className="text-xs font-semibold text-emerald-800">Sedang dikirim</span>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </section>
  );
}
