import { useState } from "react";
import { Button, Card, Input } from "../../components/ui/primitives";

interface MitraViewProps {
  shopName?: string;
  shopCity?: string;
  onCreateProduct: (payload: {
    name: string;
    category: string;
    description: string;
    price_idr: number;
    stock: number;
  }) => Promise<void>;
}

export function MitraView({ shopName, shopCity, onCreateProduct }: MitraViewProps) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Electronics");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("250000");
  const [stock, setStock] = useState("15");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onCreateProduct({
        name,
        category,
        description,
        price_idr: Number(price),
        stock: Number(stock),
      });
      setName("");
      setDescription("");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="max-w-xl space-y-6">
      <div className="border-b border-stone-200 pb-5">
        <h1 className="text-2xl font-bold tracking-tight text-stone-950">Mitra Studio</h1>
        <p className="mt-1 text-sm text-stone-600">
          {shopName ? `${shopName} (${shopCity || "Indonesia"})` : "Kelola etalase toko Anda"} : tambahkan produk baru ke
          katalog NusaMart.
        </p>
      </div>

      <Card className="p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="mitra-name" className="mb-1.5 block text-xs font-semibold text-stone-700">
              Nama Produk
            </label>
            <Input
              id="mitra-name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Monitor Light Bar Pro"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="mitra-cat" className="mb-1.5 block text-xs font-semibold text-stone-700">
                Kategori
              </label>
              <Input id="mitra-cat" value={category} onChange={(e) => setCategory(e.target.value)} required />
            </div>
            <div>
              <label htmlFor="mitra-stock" className="mb-1.5 block text-xs font-semibold text-stone-700">
                Stok Awal
              </label>
              <Input
                id="mitra-stock"
                type="number"
                min="1"
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                required
              />
            </div>
          </div>

          <div>
            <label htmlFor="mitra-price" className="mb-1.5 block text-xs font-semibold text-stone-700">
              Harga (IDR)
            </label>
            <Input
              id="mitra-price"
              type="number"
              min="1000"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              required
            />
          </div>

          <div>
            <label htmlFor="mitra-desc" className="mb-1.5 block text-xs font-semibold text-stone-700">
              Deskripsi Produk
            </label>
            <Input
              id="mitra-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Spesifikasi singkat produk"
            />
          </div>

          <Button type="submit" disabled={submitting} className="w-full">
            {submitting ? "Menyimpan produk..." : "Publikasikan Produk"}
          </Button>
        </form>
      </Card>
    </section>
  );
}
