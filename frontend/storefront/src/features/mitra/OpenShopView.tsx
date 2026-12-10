import { useState } from "react";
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
      <div className="border-b border-stone-200 pb-5">
        <h1 className="text-2xl font-bold tracking-tight text-stone-950">Buka Toko di NusaMart</h1>
        <p className="mt-1 text-sm text-stone-600">
          Upgrade akun Customer Anda ke status Mitra agar dapat mempublikasikan dan mengelola produk.
        </p>
      </div>

      <Card className="p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="shop-name" className="mb-1.5 block text-xs font-semibold text-stone-700">
              Nama Toko
            </label>
            <Input
              id="shop-name"
              required
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              placeholder="Contoh: Nusantara Tech"
            />
          </div>
          <div>
            <label htmlFor="shop-city" className="mb-1.5 block text-xs font-semibold text-stone-700">
              Kota Asal Pengiriman
            </label>
            <Input
              id="shop-city"
              required
              value={shopCity}
              onChange={(e) => setShopCity(e.target.value)}
              placeholder="Contoh: Jakarta Selatan"
            />
          </div>
          <Button type="submit" disabled={loading} className="w-full">
            {loading ? "Mengaktifkan toko..." : "Aktifkan Toko dan Jadi Mitra"}
          </Button>
        </form>
      </Card>
    </section>
  );
}
