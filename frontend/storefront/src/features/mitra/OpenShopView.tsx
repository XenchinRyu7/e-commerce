import { useState } from "react";
import { Store } from "lucide-react";
import { Button, Card, Input } from "../../components/ui/primitives";

interface OpenShopViewProps {
  onUpgrade: (shopName: string, shopCity: string) => Promise<void>;
}

export function OpenShopView({ onUpgrade }: OpenShopViewProps) {
  const [shopName, setShopName] = useState("");
  const [shopCity, setShopCity] = useState("Jakarta Selatan");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await onUpgrade(shopName, shopCity);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="mx-auto max-w-lg space-y-6">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200">
          <Store className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Buka Toko & Jadi Mitra NusaMart</h1>
          <p className="text-xs text-zinc-500">
            Upgrade akun Customer Anda ke Mitra untuk mulai berjualan dan mengelola katalog produk.
          </p>
        </div>
      </div>

      <Card className="p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-700">Nama Toko</label>
            <Input
              required
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              placeholder="Contoh: Nusantara Tech Official"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-700">Kota Lokasi Pengiriman</label>
            <Input
              required
              value={shopCity}
              onChange={(e) => setShopCity(e.target.value)}
              placeholder="Contoh: Jakarta Selatan"
            />
          </div>
          <Button type="submit" disabled={loading} className="w-full bg-emerald-600 text-white hover:bg-emerald-700">
            {loading ? "Mengaktifkan Toko..." : "Aktifkan Toko & Upgrade ke Mitra"}
          </Button>
        </form>
      </Card>
    </section>
  );
}
