import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import type { Product } from "../../domain/types";
import { formatIDR } from "../../utils/format";
import { Badge, Button, Card } from "../../components/ui/primitives";

interface CatalogViewProps {
  products: Product[];
  search: string;
  onAddToCart: (product: Product) => void;
}

export function CatalogView({ products, search, onAddToCart }: CatalogViewProps) {
  const [selectedCategory, setSelectedCategory] = useState("All");

  const categories = useMemo(
    () => ["All", ...Array.from(new Set(products.map((p) => p.category)))],
    [products]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const okCat = selectedCategory === "All" || p.category === selectedCategory;
      const okQuery = !q || p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q);
      return okCat && okQuery;
    });
  }, [products, selectedCategory, search]);

  return (
    <section className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Katalog Produk</h1>
          <p className="text-xs text-zinc-500">
            Data dari <code className="rounded bg-zinc-100 px-1 py-0.5">product-catalog-service</code> via{" "}
            <code className="rounded bg-zinc-100 px-1 py-0.5">public-api-gateway</code>
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                selectedCategory === cat
                  ? "bg-emerald-600 text-white"
                  : "border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-100"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((p) => (
          <Card key={p.id} className="flex flex-col justify-between p-5 hover:border-zinc-300 transition-colors">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">{p.category}</span>
                <Badge variant={p.stock > 5 ? "success" : "warning"}>Stok: {p.stock}</Badge>
              </div>
              <h3 className="mt-2 text-base font-semibold tracking-tight text-zinc-900">{p.name}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-500">{p.description}</p>
            </div>

            <div className="mt-6 flex items-end justify-between border-t border-zinc-100 pt-4">
              <div>
                <div className="text-[11px] text-zinc-400">Harga</div>
                <div className="text-base font-semibold tabular-nums text-zinc-950">{formatIDR(p.price_idr)}</div>
              </div>
              <Button
                size="sm"
                disabled={p.stock <= 0}
                onClick={() => onAddToCart(p)}
                className="bg-emerald-600 text-white hover:bg-emerald-700"
              >
                <Plus className="h-3.5 w-3.5" />
                Keranjang
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </section>
  );
}
