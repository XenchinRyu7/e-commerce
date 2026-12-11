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
    <section className="mx-auto max-w-md space-y-5">
      <h1 className="text-xl font-bold tracking-tight text-[#111827]">Buka Toko</h1>

      <Card className="p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="shop-name" className="mb-1.5 block text-xs font-semibold text-[#374151]">
              Nama Toko
            </label>
            <Input
              id="shop-name"
              required
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              placeholder="Nama toko Anda"
            />
          </div>
          <div>
            <label htmlFor="shop-city" className="mb-1.5 block text-xs font-semibold text-[#374151]">
              Kota Asal Pengiriman
            </label>
            <Input
              id="shop-city"
              required
              value={shopCity}
              onChange={(e) => setShopCity(e.target.value)}
              placeholder="Jakarta Selatan"
            />
          </div>
          <Button type="submit" disabled={loading} className="w-full">
            {loading ? "Memproses..." : "Buka Toko"}
          </Button>
        </form>
      </Card>
    </section>
  );
}
