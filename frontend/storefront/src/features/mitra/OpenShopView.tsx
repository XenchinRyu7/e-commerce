import { useState } from "react";
import { MapPin, Store, Truck } from "lucide-react";
import type { ShopOnboardingMeta } from "../../utils/buyerProfile";
import { Button, Card, Input } from "../../components/ui/primitives";

interface OpenShopViewProps {
  defaultPhone?: string;
  onUpgrade: (meta: ShopOnboardingMeta) => Promise<void>;
}

const SHOP_CATEGORIES = [
  "Elektronik",
  "Komputer & Aksesoris",
  "Workspace & Kantor",
  "Fashion",
  "Rumah Tangga",
  "Hobi & Koleksi",
  "Lainnya",
];

const PROVINCES = [
  "DKI Jakarta",
  "Jawa Barat",
  "Banten",
  "Jawa Tengah",
  "DI Yogyakarta",
  "Jawa Timur",
  "Bali",
  "Sumatera Utara",
  "Sulawesi Selatan",
  "Kalimantan Timur",
];

const COURIER_OPTIONS = ["JNE", "SiCepat", "J&T", "AnterAja"];

const toSlug = (val: string) =>
  val
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 32);

export function OpenShopView({ defaultPhone = "", onUpgrade }: OpenShopViewProps) {
  const [shopName, setShopName] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [slug, setSlug] = useState("");
  const [category, setCategory] = useState("Elektronik");
  const [phone, setPhone] = useState(defaultPhone);
  const [description, setDescription] = useState("");

  const [province, setProvince] = useState("DKI Jakarta");
  const [city, setCity] = useState("");
  const [district, setDistrict] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [address, setAddress] = useState("");
  const [couriers, setCouriers] = useState<string[]>(["JNE", "SiCepat"]);

  const [loading, setLoading] = useState(false);

  const effectiveSlug = slugTouched ? slug : toSlug(shopName);

  const toggleCourier = (c: string) => {
    setCouriers((prev) => (prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopName.trim() || !city.trim() || !address.trim()) return;
    setLoading(true);
    try {
      await onUpgrade({
        shopName: shopName.trim(),
        slug: effectiveSlug || toSlug(shopName),
        category,
        phone: phone.trim(),
        description: description.trim(),
        province,
        city: city.trim(),
        district: district.trim(),
        postalCode: postalCode.trim(),
        address: address.trim(),
        couriers: couriers.length > 0 ? couriers : ["JNE"],
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="space-y-5">
      <div className="border-b border-[#E5E7EB] pb-3">
        <h1 className="text-lg font-bold tracking-tight text-[#111827]">Buka Toko</h1>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-8 space-y-5">
          {/* Step 1: Informasi Toko */}
          <Card className="p-6 space-y-4">
            <h2 className="border-b border-[#F3F4F6] pb-3 text-sm font-bold text-[#111827]">
              1. Informasi Toko
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
              <div>
                <label htmlFor="shop-name" className="mb-1.5 block font-semibold text-[#374151]">
                  Nama Toko
                </label>
                <Input
                  id="shop-name"
                  required
                  minLength={3}
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  placeholder="Contoh: Nusantara Tech Store"
                />
              </div>

              <div>
                <label htmlFor="shop-slug" className="mb-1.5 block font-semibold text-[#374151]">
                  Domain Toko
                </label>
                <div className="flex items-center rounded-lg border border-[#D0D5DD] bg-white focus-within:border-[#00AA5B]">
                  <span className="select-none pl-3 text-xs text-[#6B7280]">nusamart.id/</span>
                  <input
                    id="shop-slug"
                    required
                    value={effectiveSlug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      setSlug(toSlug(e.target.value));
                    }}
                    placeholder="nama-toko"
                    className="h-10 w-full bg-transparent pr-3 text-sm text-[#111827] placeholder:text-[#98A2B3] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="shop-cat" className="mb-1.5 block font-semibold text-[#374151]">
                  Kategori Utama
                </label>
                <select
                  id="shop-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[#D0D5DD] bg-white px-3 text-sm text-[#111827] focus:border-[#00AA5B] focus:outline-none"
                >
                  {SHOP_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="shop-phone" className="mb-1.5 block font-semibold text-[#374151]">
                  Nomor WhatsApp / Telepon Toko
                </label>
                <Input
                  id="shop-phone"
                  required
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0812-xxxx-xxxx"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="shop-desc" className="mb-1.5 block font-semibold text-[#374151]">
                  Deskripsi Singkat &amp; Jam Operasional
                </label>
                <textarea
                  id="shop-desc"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Contoh: Menyediakan aksesoris kerja original bergaransi. Pengiriman Senin–Sabtu s/d 17.00 WIB."
                  className="w-full rounded-lg border border-[#D0D5DD] bg-white px-3.5 py-2.5 text-sm text-[#111827] placeholder:text-[#98A2B3] focus:border-[#00AA5B] focus:outline-none"
                />
              </div>
            </div>
          </Card>

          {/* Step 2: Alamat Pengiriman / Pickup */}
          <Card className="p-6 space-y-4">
            <h2 className="border-b border-[#F3F4F6] pb-3 text-sm font-bold text-[#111827]">
              2. Alamat Pickup &amp; Pengiriman
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
              <div>
                <label htmlFor="shop-prov" className="mb-1.5 block font-semibold text-[#374151]">
                  Provinsi
                </label>
                <select
                  id="shop-prov"
                  value={province}
                  onChange={(e) => setProvince(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[#D0D5DD] bg-white px-3 text-sm text-[#111827] focus:border-[#00AA5B] focus:outline-none"
                >
                  {PROVINCES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="shop-city" className="mb-1.5 block font-semibold text-[#374151]">
                  Kota / Kabupaten
                </label>
                <Input
                  id="shop-city"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Contoh: Jakarta Selatan"
                />
              </div>

              <div>
                <label htmlFor="shop-dist" className="mb-1.5 block font-semibold text-[#374151]">
                  Kecamatan
                </label>
                <Input
                  id="shop-dist"
                  required
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  placeholder="Contoh: Kebayoran Baru"
                />
              </div>

              <div>
                <label htmlFor="shop-zip" className="mb-1.5 block font-semibold text-[#374151]">
                  Kode Pos
                </label>
                <Input
                  id="shop-zip"
                  required
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  placeholder="12730"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="shop-address" className="mb-1.5 block font-semibold text-[#374151]">
                  Alamat Lengkap Gudang / Toko
                </label>
                <Input
                  id="shop-address"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Jl. Kemang Selatan No. 18, RT 03/RW 05"
                />
              </div>

              <div className="sm:col-span-2 space-y-2">
                <span className="block font-semibold text-[#374151]">Kurir Pengiriman Aktif</span>
                <div className="flex flex-wrap gap-2">
                  {COURIER_OPTIONS.map((c) => {
                    const active = couriers.includes(c);
                    return (
                      <button
                        key={c}
                        type="button"
                        onClick={() => toggleCourier(c)}
                        aria-pressed={active}
                        className={`h-8 rounded-lg border px-3 text-xs font-semibold transition-colors ${
                          active
                            ? "border-[#00AA5B] bg-[#EBFBF3] text-[#008A48]"
                            : "border-[#D0D5DD] bg-white text-[#4B5563] hover:bg-[#F9FAFB]"
                        }`}
                      >
                        {c}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* Right Live Preview & Submit */}
        <aside className="lg:col-span-4 lg:sticky lg:top-28 space-y-4">
          <Card className="p-5 space-y-4">
            <div className="text-xs font-bold text-[#6B7280]">Pratinjau Toko</div>
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#111827] text-white">
                <Store className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <div className="truncate text-sm font-bold text-[#111827]">
                  {shopName.trim() || "Nama Toko Anda"}
                </div>
                <div className="truncate font-mono text-[11px] text-[#6B7280]">
                  nusamart.id/{effectiveSlug || "domain-toko"}
                </div>
              </div>
            </div>

            <div className="space-y-2 border-t border-[#F3F4F6] pt-3 text-xs text-[#4B5563]">
              <div className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-[#00AA5B]" />
                <span className="truncate">
                  {city.trim() ? `${city.trim()}, ${province}` : "Kota asal belum diisi"}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Truck className="h-3.5 w-3.5 shrink-0 text-[#6B7280]" />
                <span className="truncate">
                  {couriers.length > 0 ? couriers.join(", ") : "Pilih minimal 1 kurir"}
                </span>
              </div>
            </div>

            <Button type="submit" disabled={loading || couriers.length === 0} className="w-full">
              {loading ? "Membuka Toko..." : "Buka Toko Sekarang"}
            </Button>
          </Card>
        </aside>
      </form>
    </section>
  );
}
