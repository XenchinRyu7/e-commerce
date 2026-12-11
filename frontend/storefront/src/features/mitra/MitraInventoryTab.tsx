import { useState } from "react";
import type { Product } from "../../domain/types";
import { formatIDR } from "../../utils/format";
import { getProductImage } from "../../utils/productImages";
import { Badge, Button, Card, Input } from "../../components/ui/primitives";

interface MitraInventoryTabProps {
  products: Product[];
  onCreate: (payload: {
    name: string;
    category: string;
    description: string;
    price_idr: number;
    stock: number;
  }) => Promise<void>;
  onUpdate: (id: string, payload: { price_idr: number; stock: number }) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export function MitraInventoryTab({ products, onCreate, onUpdate, onDelete }: MitraInventoryTabProps) {
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Electronics");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("250000");
  const [stock, setStock] = useState("15");
  const [submitting, setSubmitting] = useState(false);

  const [editingId, setEditingId] = useState("");
  const [editPrice, setEditPrice] = useState("");
  const [editStock, setEditStock] = useState("");

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onCreate({
        name,
        category,
        description,
        price_idr: Number(price),
        stock: Number(stock),
      });
      setName("");
      setDescription("");
      setShowForm(false);
    } finally {
      setSubmitting(false);
    }
  };

  const startEdit = (p: Product) => {
    setEditingId(p.id);
    setEditPrice(String(p.price_idr));
    setEditStock(String(p.stock));
  };

  const saveEdit = async (id: string) => {
    await onUpdate(id, { price_idr: Number(editPrice), stock: Number(editStock) });
    setEditingId("");
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-stone-950">Manajemen Inventaris SKU</h2>
          <p className="text-xs text-stone-600">Kelola harga, stok, dan status produk toko Anda.</p>
        </div>
        <Button size="sm" onClick={() => setShowForm((v) => !v)}>
          {showForm ? "Tutup Form" : "Tambah Produk Baru"}
        </Button>
      </div>

      {showForm && (
        <Card className="p-5">
          <form onSubmit={handleAdd} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="mitra-name" className="mb-1 block text-xs font-semibold text-stone-700">
                Nama Produk
              </label>
              <Input id="mitra-name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Contoh: Monitor Light Bar Pro" />
            </div>
            <div>
              <label htmlFor="mitra-cat" className="mb-1 block text-xs font-semibold text-stone-700">
                Kategori
              </label>
              <Input id="mitra-cat" required value={category} onChange={(e) => setCategory(e.target.value)} />
            </div>
            <div>
              <label htmlFor="mitra-stock" className="mb-1 block text-xs font-semibold text-stone-700">
                Stok Awal
              </label>
              <Input id="mitra-stock" type="number" min="0" required value={stock} onChange={(e) => setStock(e.target.value)} />
            </div>
            <div>
              <label htmlFor="mitra-price" className="mb-1 block text-xs font-semibold text-stone-700">
                Harga (IDR)
              </label>
              <Input id="mitra-price" type="number" min="1000" required value={price} onChange={(e) => setPrice(e.target.value)} />
            </div>
            <div>
              <label htmlFor="mitra-desc" className="mb-1 block text-xs font-semibold text-stone-700">
                Deskripsi Singkat
              </label>
              <Input id="mitra-desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Spesifikasi utama produk" />
            </div>
            <div className="sm:col-span-2 flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setShowForm(false)}>
                Batal
              </Button>
              <Button type="submit" size="sm" disabled={submitting}>
                {submitting ? "Menyimpan..." : "Simpan ke Katalog"}
              </Button>
            </div>
          </form>
        </Card>
      )}

      <Card className="overflow-hidden">
        {products.length === 0 ? (
          <div className="p-8 text-center text-xs text-stone-600">
            Toko Anda belum memiliki produk. Klik Tambah Produk Baru untuk mulai berjualan.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-stone-200 bg-stone-50 text-[11px] text-stone-600">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">SKU</th>
                  <th className="px-4 py-2.5 font-semibold">Nama Produk</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Harga</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Stok</th>
                  <th className="px-4 py-2.5 font-semibold">Status</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {products.map((p) => {
                  const isEditing = editingId === p.id;
                  return (
                    <tr key={p.id} className="hover:bg-[#F9FAFB]">
                      <td className="px-4 py-3 font-mono text-[#6B7280]">{p.id}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <img
                            src={getProductImage(p)}
                            alt={p.name}
                            className="h-10 w-10 rounded-lg border border-[#E5E7EB] object-cover bg-[#F4F5F7] shrink-0"
                          />
                          <div>
                            <div className="font-semibold text-[#111827]">{p.name}</div>
                            <div className="text-[11px] text-[#6B7280]">{p.category}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">
                        {isEditing ? (
                          <Input
                            aria-label="Edit harga"
                            type="number"
                            min="1000"
                            value={editPrice}
                            onChange={(e) => setEditPrice(e.target.value)}
                            className="w-28 ml-auto text-right"
                          />
                        ) : (
                          formatIDR(p.price_idr)
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">
                        {isEditing ? (
                          <Input
                            aria-label="Edit stok"
                            type="number"
                            min="0"
                            value={editStock}
                            onChange={(e) => setEditStock(e.target.value)}
                            className="w-20 ml-auto text-right"
                          />
                        ) : (
                          <span className={p.stock <= 5 ? "font-bold text-amber-800" : "text-stone-900"}>{p.stock}</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={p.status === "ACTIVE" ? "success" : "destructive"}>{p.status}</Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {isEditing ? (
                            <>
                              <Button size="sm" onClick={() => void saveEdit(p.id)}>
                                Simpan
                              </Button>
                              <Button size="sm" variant="outline" onClick={() => setEditingId("")}>
                                Batal
                              </Button>
                            </>
                          ) : (
                            <>
                              <Button size="sm" variant="outline" onClick={() => startEdit(p)}>
                                Edit
                              </Button>
                              <Button size="sm" variant="destructive" onClick={() => void onDelete(p.id)}>
                                Hapus
                              </Button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
