import { useState } from "react";
import type { Order, Product, Shipment } from "../../domain/types";
import { formatIDR } from "../../utils/format";
import { Badge, Card } from "../../components/ui/primitives";
import { MitraInventoryTab } from "./MitraInventoryTab";
import { MitraOrdersTab } from "./MitraOrdersTab";

interface MitraViewProps {
  shopName?: string;
  shopCity?: string;
  shopRole?: string;
  mitraProducts: Product[];
  mitraOrders: Order[];
  shipments: Shipment[];
  onCreateProduct: (payload: {
    name: string;
    category: string;
    description: string;
    price_idr: number;
    stock: number;
  }) => Promise<void>;
  onUpdateProduct: (id: string, payload: { price_idr: number; stock: number }) => Promise<void>;
  onDeleteProduct: (id: string) => Promise<void>;
  onDispatchOrder: (orderId: string) => Promise<void>;
  onMarkDelivered: (orderId: string) => Promise<void>;
}

export function MitraView({
  shopName,
  shopCity,
  shopRole,
  mitraProducts,
  mitraOrders,
  shipments,
  onCreateProduct,
  onUpdateProduct,
  onDeleteProduct,
  onDispatchOrder,
  onMarkDelivered,
}: MitraViewProps) {
  const [tab, setTab] = useState<"inventory" | "orders">("inventory");

  const lowStockCount = mitraProducts.filter((p) => p.stock <= 5).length;
  const pendingShipCount = mitraOrders.filter((o) => o.status === "PROCESSING").length;
  const totalRevenue = mitraOrders
    .filter((o) => o.status !== "CANCELLED")
    .reduce((sum, o) => sum + o.total_price_idr, 0);

  return (
    <section className="space-y-6">
      <div className="flex flex-col justify-between gap-3 border-b border-stone-200 pb-5 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-stone-950">
              {shopName || "Seller Center"}
            </h1>
            <Badge variant="success">{shopRole || "SELLER_OWNER"}</Badge>
          </div>
          <p className="mt-1 text-sm text-stone-600">
            Dashboard manajemen toko ({shopCity || "Indonesia"}) untuk inventaris SKU dan pemenuhan pesanan.
          </p>
        </div>

        <div className="flex gap-2" role="tablist" aria-label="Menu Mitra Studio">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "inventory"}
            onClick={() => setTab("inventory")}
            className={`min-h-11 sm:min-h-9 rounded-lg px-4 text-xs font-semibold transition-colors ${
              tab === "inventory"
                ? "bg-emerald-700 text-white"
                : "border border-stone-300 bg-white text-stone-700 hover:bg-stone-100"
            }`}
          >
            Inventaris ({mitraProducts.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "orders"}
            onClick={() => setTab("orders")}
            className={`min-h-11 sm:min-h-9 rounded-lg px-4 text-xs font-semibold transition-colors ${
              tab === "orders"
                ? "bg-emerald-700 text-white"
                : "border border-stone-300 bg-white text-stone-700 hover:bg-stone-100"
            }`}
          >
            Pesanan Masuk ({mitraOrders.length})
          </button>
        </div>
      </div>

      {/* Store KPI strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card className="p-4">
          <span className="text-xs font-medium text-stone-600">Total SKU Toko</span>
          <div className="mt-1.5 text-2xl font-bold tabular-nums text-stone-950">{mitraProducts.length}</div>
        </Card>
        <Card className="p-4">
          <span className="text-xs font-medium text-stone-600">Stok Menipis (&le; 5)</span>
          <div className="mt-1.5 text-2xl font-bold tabular-nums text-amber-800">{lowStockCount}</div>
        </Card>
        <Card className="p-4">
          <span className="text-xs font-medium text-stone-600">Perlu Dikirim</span>
          <div className="mt-1.5 text-2xl font-bold tabular-nums text-stone-950">{pendingShipCount}</div>
        </Card>
        <Card className="p-4">
          <span className="text-xs font-medium text-stone-600">Estimasi Omzet</span>
          <div className="mt-1.5 text-xl font-bold tabular-nums text-emerald-800">{formatIDR(totalRevenue)}</div>
        </Card>
      </div>

      {tab === "inventory" ? (
        <MitraInventoryTab
          products={mitraProducts}
          onCreate={onCreateProduct}
          onUpdate={onUpdateProduct}
          onDelete={onDeleteProduct}
        />
      ) : (
        <MitraOrdersTab
          orders={mitraOrders}
          shipments={shipments}
          onDispatch={onDispatchOrder}
          onMarkDelivered={onMarkDelivered}
        />
      )}
    </section>
  );
}
