import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Heart, MapPin, Package, Store, User as UserIcon } from "lucide-react";
import type { Order, Product, User } from "../../domain/types";
import { formatIDR } from "../../utils/format";
import { getProductImage } from "../../utils/productImages";
import { Badge, Button, Card, Input } from "../../components/ui/primitives";

interface ProfileViewProps {
  user: User;
  orders: Order[];
  products: Product[];
  wishlist: string[];
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (product: Product) => void;
}

interface Address {
  id: string;
  label: string;
  recipient: string;
  phone: string;
  detail: string;
  isPrimary: boolean;
}

export function ProfileView({
  user,
  orders,
  products,
  wishlist,
  onToggleWishlist,
  onAddToCart,
}: ProfileViewProps) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = (searchParams.get("tab") as "bio" | "addresses" | "wishlist") || "bio";

  const [phone, setPhone] = useState("0812-8890-1234");
  const [birthDate, setBirthDate] = useState("1997-08-14");
  const [gender, setGender] = useState("Laki-laki");
  const [savedNotice, setSavedNotice] = useState(false);

  const [addresses, setAddresses] = useState<Address[]>([
    {
      id: "addr_1",
      label: "Rumah",
      recipient: user.name,
      phone: "0812-8890-1234",
      detail: "Jl. Kemang Raya No. 42, Jakarta Selatan, DKI Jakarta 12730",
      isPrimary: true,
    },
    {
      id: "addr_2",
      label: "Kantor",
      recipient: user.name,
      phone: "0812-8890-1234",
      detail: "Gedung Sudirman Tower Lt. 14, Jakarta Pusat, DKI Jakarta 10220",
      isPrimary: false,
    },
  ]);

  const [showAddAddr, setShowAddAddr] = useState(false);
  const [label, setLabel] = useState("");
  const [detail, setDetail] = useState("");

  const wishedProducts = products.filter((p) => wishlist.includes(p.id));
  const totalSpent = orders
    .filter((o) => o.status !== "CANCELLED")
    .reduce((sum, o) => sum + o.total_price_idr, 0);

  const initials = user.name
    .split(" ")
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() ?? "")
    .join("");

  const setTab = (tab: string) => setSearchParams({ tab });

  return (
    <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left Sidebar */}
      <aside className="lg:col-span-4 space-y-4">
        <Card className="p-5 space-y-4">
          <div className="flex items-center gap-3.5">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#111827] text-sm font-bold text-white shrink-0">
              {initials || "U"}
            </span>
            <div className="min-w-0">
              <h1 className="truncate text-base font-bold text-[#111827]">{user.name}</h1>
              <p className="truncate text-xs text-[#6B7280]">{user.email}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 border-t border-[#F3F4F6] pt-4 text-center">
            <div className="rounded-lg bg-[#F9FAFB] p-3">
              <div className="text-[11px] text-[#6B7280]">Transaksi</div>
              <div className="mt-0.5 text-base font-bold tabular-nums text-[#111827]">{orders.length}</div>
            </div>
            <div className="rounded-lg bg-[#F9FAFB] p-3">
              <div className="text-[11px] text-[#6B7280]">Total Belanja</div>
              <div className="mt-0.5 text-xs font-bold tabular-nums text-[#008A48]">{formatIDR(totalSpent)}</div>
            </div>
          </div>

          <div className="space-y-1 border-t border-[#F3F4F6] pt-3 text-xs">
            {[
              { id: "bio", icon: UserIcon, label: "Biodata Diri" },
              { id: "addresses", icon: MapPin, label: `Daftar Alamat (${addresses.length})` },
              { id: "wishlist", icon: Heart, label: `Wishlist (${wishedProducts.length})` },
            ].map(({ id, icon: Icon, label: text }) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 font-semibold transition-colors ${
                  activeTab === id
                    ? "bg-[#EBFBF3] text-[#008A48]"
                    : "text-[#4B5563] hover:bg-[#F9FAFB] hover:text-[#111827]"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{text}</span>
              </button>
            ))}
            <button
              type="button"
              onClick={() => navigate("/orders")}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 font-semibold text-[#4B5563] hover:bg-[#F9FAFB] hover:text-[#111827]"
            >
              <Package className="h-4 w-4" />
              <span>Riwayat Transaksi</span>
            </button>
          </div>
        </Card>

        <Card className="p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#EBFBF3] text-[#008A48] shrink-0">
              <Store className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <div className="truncate text-xs font-bold text-[#111827]">
                {user.role === "SELLER" ? user.shop_name || "Toko Saya" : "Buka Toko"}
              </div>
              <div className="truncate text-[11px] text-[#6B7280]">
                {user.role === "SELLER" ? "Seller Center" : "Gratis tanpa biaya"}
              </div>
            </div>
          </div>
          <Button
            size="sm"
            variant={user.role === "SELLER" ? "primary" : "outline"}
            onClick={() => navigate(user.role === "SELLER" ? "/seller" : "/open-shop")}
          >
            {user.role === "SELLER" ? "Buka" : "Daftar"}
          </Button>
        </Card>
      </aside>

      {/* Right Main Panel */}
      <div className="lg:col-span-8">
        {activeTab === "bio" && (
          <Card className="p-6 space-y-5">
            <h2 className="border-b border-[#F3F4F6] pb-3 text-base font-bold text-[#111827]">Biodata Diri</h2>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                setSavedNotice(true);
                window.setTimeout(() => setSavedNotice(false), 2500);
              }}
              className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs"
            >
              <div>
                <label className="mb-1.5 block font-semibold text-[#374151]">Nama</label>
                <Input value={user.name} disabled />
              </div>
              <div>
                <label className="mb-1.5 block font-semibold text-[#374151]">Email</label>
                <Input value={user.email} disabled />
              </div>
              <div>
                <label className="mb-1.5 block font-semibold text-[#374151]">Nomor HP</label>
                <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
              </div>
              <div>
                <label className="mb-1.5 block font-semibold text-[#374151]">Tanggal Lahir</label>
                <Input type="date" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} />
              </div>
              <div>
                <label className="mb-1.5 block font-semibold text-[#374151]">Jenis Kelamin</label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[#D0D5DD] bg-white px-3 text-sm text-[#111827] focus:border-[#00AA5B] focus:outline-none"
                >
                  <option value="Laki-laki">Laki-laki</option>
                  <option value="Perempuan">Perempuan</option>
                </select>
              </div>
              <div className="sm:col-span-2 flex items-center justify-between pt-2">
                <span className="text-xs font-medium text-[#008A48]">
                  {savedNotice ? "Perubahan disimpan." : ""}
                </span>
                <Button type="submit" size="sm">Simpan</Button>
              </div>
            </form>
          </Card>
        )}

        {activeTab === "addresses" && (
          <Card className="p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#F3F4F6] pb-3">
              <h2 className="text-base font-bold text-[#111827]">Daftar Alamat</h2>
              <Button size="sm" variant="outline" onClick={() => setShowAddAddr((v) => !v)}>
                {showAddAddr ? "Tutup" : "+ Alamat Baru"}
              </Button>
            </div>

            {showAddAddr && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!label.trim() || !detail.trim()) return;
                  setAddresses((prev) => [
                    ...prev,
                    {
                      id: "addr_" + Date.now(),
                      label: label.trim(),
                      recipient: user.name,
                      phone,
                      detail: detail.trim(),
                      isPrimary: false,
                    },
                  ]);
                  setLabel("");
                  setDetail("");
                  setShowAddAddr(false);
                }}
                className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-4 space-y-3"
              >
                <Input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Label (Rumah / Kantor)" required />
                <Input value={detail} onChange={(e) => setDetail(e.target.value)} placeholder="Alamat lengkap" required />
                <div className="flex justify-end">
                  <Button type="submit" size="sm">Simpan</Button>
                </div>
              </form>
            )}

            <div className="space-y-3">
              {addresses.map((a) => (
                <div
                  key={a.id}
                  className={`rounded-xl border p-4 text-xs ${
                    a.isPrimary ? "border-[#00AA5B] bg-[#EBFBF3]/40" : "border-[#E5E7EB]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[#111827]">{a.label}</span>
                      {a.isPrimary && <Badge variant="success">Utama</Badge>}
                    </div>
                    {!a.isPrimary && (
                      <button
                        type="button"
                        onClick={() =>
                          setAddresses((prev) => prev.map((x) => ({ ...x, isPrimary: x.id === a.id })))
                        }
                        className="font-semibold text-[#008A48] hover:underline"
                      >
                        Jadikan Utama
                      </button>
                    )}
                  </div>
                  <div className="mt-1 font-medium text-[#1F2937]">{a.recipient} · {a.phone}</div>
                  <p className="mt-0.5 text-[#6B7280]">{a.detail}</p>
                </div>
              ))}
            </div>
          </Card>
        )}

        {activeTab === "wishlist" && (
          <Card className="p-6 space-y-4">
            <h2 className="border-b border-[#F3F4F6] pb-3 text-base font-bold text-[#111827]">
              Wishlist ({wishedProducts.length})
            </h2>
            {wishedProducts.length === 0 ? (
              <div className="py-10 text-center text-xs text-[#6B7280]">Wishlist masih kosong.</div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {wishedProducts.map((p) => (
                  <div key={p.id} className="rounded-xl border border-[#E5E7EB] p-3 flex gap-3">
                    <img
                      src={getProductImage(p)}
                      alt={p.name}
                      className="h-16 w-16 rounded-lg object-cover bg-[#F4F5F7] shrink-0"
                    />
                    <div className="flex flex-1 flex-col justify-between min-w-0">
                      <div>
                        <div className="truncate text-xs font-bold text-[#111827]">{p.name}</div>
                        <div className="text-sm font-extrabold text-[#111827]">{formatIDR(p.price_idr)}</div>
                      </div>
                      <div className="flex items-center gap-2 pt-1">
                        <Button size="sm" onClick={() => onAddToCart(p)}>+ Keranjang</Button>
                        <button
                          type="button"
                          onClick={() => onToggleWishlist(p.id)}
                          className="text-xs text-[#6B7280] hover:text-[#B91C1C]"
                        >
                          Hapus
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        )}
      </div>
    </section>
  );
}
