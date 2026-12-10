import type { Product } from "../../domain/types";
import { formatIDR } from "../../utils/format";
import { Badge, Button, Card } from "../../components/ui/primitives";

interface AdminViewProps {
  products: Product[];
  onModerate: (productId: string, status: "ACTIVE" | "BLOCKED") => void;
}

export function AdminView({ products, onModerate }: AdminViewProps) {
  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Internal Back-Office (Trust & Safety)</h1>
        <p className="text-xs text-zinc-500">
          Lewat <code className="rounded bg-zinc-100 px-1 py-0.5">internal-admin-gateway (:8090)</code>. Wajib role{" "}
          <code className="rounded bg-zinc-100 px-1 py-0.5">SUPER_ADMIN</code> /{" "}
          <code className="rounded bg-zinc-100 px-1 py-0.5">MODERATOR</code> & otomatis mencatat{" "}
          <code className="rounded bg-zinc-100 px-1 py-0.5">X-Admin-ID</code>.
        </p>
      </div>

      <div className="space-y-2.5">
        {products.map((p) => (
          <Card key={p.id} className="flex items-center justify-between p-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs text-zinc-500">{p.id}</span>
                <span className="text-sm font-medium text-zinc-900">{p.name}</span>
                <Badge variant={p.status === "ACTIVE" ? "success" : "destructive"}>{p.status}</Badge>
              </div>
              <div className="text-xs text-zinc-500">
                Merchant: {p.merchant_id} · {formatIDR(p.price_idr)} · Stok: {p.stock}
              </div>
            </div>
            <Button size="sm" variant="destructive" onClick={() => onModerate(p.id, "BLOCKED")}>
              Blokir Produk
            </Button>
          </Card>
        ))}
      </div>
    </section>
  );
}
