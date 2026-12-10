import { useState } from "react";
import { Button, Card, Input } from "../../components/ui/primitives";

interface MitraViewProps {
  onCreateProduct: (payload: {
    name: string;
    category: string;
    description: string;
    price_idr: number;
    stock: number;
  }) => Promise<void>;
}

export function MitraView({ onCreateProduct }: MitraViewProps) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Electronics");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("250000");
  const [stock, setStock] = useState("15");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onCreateProduct({
      name,
      category,
      description,
      price_idr: Number(price),
      stock: Number(stock),
    });
    setName("");
    setDescription("");
  };

  return (
    <section className="max-w-lg space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Mitra Studio</h1>
        <p className="text-xs text-zinc-500">
          Kelola etalase toko dan publikasikan produk baru ke{" "}
          <code className="rounded bg-zinc-100 px-1 py-0.5">product-catalog-service</code>.
        </p>
      </div>
      <Card className="p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-700">Nama Produk</label>
            <Input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Contoh: Monitor Light Bar Pro" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-700">Kategori</label>
              <Input value={category} onChange={(e) => setCategory(e.target.value)} required />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-700">Stok</label>
              <Input type="number" min="1" value={stock} onChange={(e) => setStock(e.target.value)} required />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-700">Harga (IDR)</label>
            <Input type="number" min="1000" value={price} onChange={(e) => setPrice(e.target.value)} required />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-700">Deskripsi</label>
            <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Spesifikasi singkat produk..." />
          </div>
          <Button type="submit" className="w-full bg-emerald-600 text-white hover:bg-emerald-700">
            Publikasikan Produk
          </Button>
        </form>
      </Card>
    </section>
  );
}
