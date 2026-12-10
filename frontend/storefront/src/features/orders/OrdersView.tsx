import { CheckCircle2, CreditCard, Truck } from "lucide-react";
import type { Order, Payment, Shipment } from "../../domain/types";
import { formatIDR } from "../../utils/format";
import { Badge, Button, Card } from "../../components/ui/primitives";

interface OrdersViewProps {
  orders: Order[];
  payments: Payment[];
  shipments: Shipment[];
  onConfirmPayment: (paymentId: string) => void;
  onDispatchShipment: (orderId: string) => void;
}

const statusVariant = (status: Order["status"]) => {
  if (status === "COMPLETED" || status === "DELIVERED") return "success" as const;
  if (status === "SHIPPED" || status === "PROCESSING") return "default" as const;
  if (status === "PENDING_PAYMENT") return "warning" as const;
  return "destructive" as const;
};

export function OrdersView({
  orders,
  payments,
  shipments,
  onConfirmPayment,
  onDispatchShipment,
}: OrdersViewProps) {
  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Daftar Pesanan & Pelacakan</h1>
        <p className="text-xs text-zinc-500">
          State machine lintas <code className="rounded bg-zinc-100 px-1 py-0.5">order-service</code>,{" "}
          <code className="rounded bg-zinc-100 px-1 py-0.5">payment-service</code>, dan{" "}
          <code className="rounded bg-zinc-100 px-1 py-0.5">shipping-service</code>.
        </p>
      </div>

      {orders.length === 0 ? (
        <Card className="p-8 text-center text-sm text-zinc-500">
          Belum ada pesanan. Tambahkan produk ke keranjang untuk mulai checkout.
        </Card>
      ) : (
        <div className="space-y-3">
          {orders.map((o) => {
            const pay = payments.find((p) => p.order_id === o.id);
            const ship = shipments.find((s) => s.order_id === o.id);
            return (
              <Card key={o.id} className="p-5">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-zinc-900">{o.id}</span>
                      <Badge variant={statusVariant(o.status)}>{o.status}</Badge>
                      {pay?.escrow_status === "HELD_IN_ESCROW" && <Badge variant="success">ESCROW HELD</Badge>}
                    </div>
                    <div className="text-sm font-medium text-zinc-900">
                      {o.product_name} <span className="text-zinc-400">× {o.quantity}</span>
                    </div>
                    <div className="text-xs text-zinc-500 tabular-nums">
                      Total: <strong className="text-zinc-900">{formatIDR(pay?.amount_idr ?? o.total_price_idr)}</strong>
                      {pay && (
                        <span className="ml-3">
                          {pay.method}: <code className="font-mono text-zinc-700">{pay.virtual_number}</code>
                        </span>
                      )}
                    </div>
                    {ship && (
                      <div className="mt-1 flex items-center gap-2 text-xs text-emerald-700">
                        <Truck className="h-3.5 w-3.5" />
                        <span>
                          {ship.courier} — Resi <strong className="font-mono">{ship.awb_number}</strong> ({ship.status})
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {o.status === "PENDING_PAYMENT" && pay && (
                      <Button
                        size="sm"
                        className="bg-emerald-600 text-white hover:bg-emerald-700"
                        onClick={() => onConfirmPayment(pay.id)}
                      >
                        <CreditCard className="h-3.5 w-3.5" />
                        Bayar ({pay.method})
                      </Button>
                    )}
                    {o.status === "PROCESSING" && !ship && (
                      <Button size="sm" variant="outline" onClick={() => onDispatchShipment(o.id)}>
                        <Truck className="h-3.5 w-3.5" />
                        Request Pickup Kurir
                      </Button>
                    )}
                    {o.status === "SHIPPED" && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-zinc-500">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                        Dalam pengiriman
                      </span>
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
