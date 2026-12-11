import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Heart, MapPin, Package, Shield, Store, User as UserIcon } from "lucide-react";
import type { Order, Product, User } from "../../domain/types";
import { formatIDR } from "../../utils/format";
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

  const [addresses, setAddresses] = useState<Address[]>([
    {
      id: "addr_1",
      label: "Rumah Utama",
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
      {/* Left Buyer Profile Sidebar */}
      <aside className="lg:col-span-4 space-y-4">
        <Card className="p-5 space-y-4">
          <div className="flex items-center gap-3.5">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-emerald-700 text-base font-bold text-white shrink-0">
              {initials || "U"}
            </span>
            <div className="min-w-0">
              <h1 className="truncate text-base font-bold text-stone-950">{user.name}</h1>
              <p className="truncate text-xs text-stone-500">{user.email}</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                <Badge variant={user.role === "SELLER" ? "success" : "neutral"}>
                  {user.active_shop_role ?? user.role}
                </Badge>
                <Badge variant="success">{user.status ?? "ACTIVE"}</Badge>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 border-t border-stone-100 pt-4 text-center">
            <div className="rounded-xl bg-stone-50 p-3">
              <div className="text-[11px] text-stone-500">Total Pesanan</div>
              <div className="mt-0.5 text-lg font-bold text-stone-950">{orders.length}</div>
            </div>
            <div className="rounded-xl bg-stone-50 p-3">
              <div className="text-[11px] text-stone-500">Total Belanja</div>
              <div className="mt-0.5 text-xs font-bold text-emerald-800">{formatIDR(totalSpent)}</div>
            </div>
          </div>

          <div className="space-y-1 border-t border-stone-100 pt-3 text-xs">
            {[
              { id: "bio", icon: UserIcon, label: "Biodata & Keamanan Akun" },
              { id: "addresses", icon: MapPin, label: `Daftar Alamat (${addresses.length})` },
              { id: "wishlist", icon: Heart, label: `Wishlist Saya (${wishedProducts.length})` },
            ].map(({ id, icon: Icon, label: text }) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 font-semibold transition-colors cursor-pointer ${
                  activeTab === id
                    ? "bg-emerald-50 text-emerald-800"
                    : "text-stone-600 hover:bg-stone-50 hover:text-stone-950"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{text}</span>
              </button>
            ))}
            <button
              type="button"
              onClick={() => navigate("/orders")}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 font-semibold text-stone-600 hover:bg-stone-50 hover:text-stone-950 cursor-pointer"
            >
              <Package className="h-4 w-4" />
              <span>Riwayat Transaksi ({orders.length})</span>
            </button>
          </div>
        </Card>

        {/* Contextual Seller Card inside Profile (not explicit in main navbar) */}
        <Card className="p-5 bg-stone-50/70 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-bold text-stone-900">
            <Store className="h-4 w-4 text-emerald-700" />
            <span>{user.role === "SELLER" ? user.shop_name || "Toko Saya" : "Ingin Berjualan di NusaMart?"}</span>
          </div>
          <p className="text-xs leading-relaxed text-stone-600">
            {user.role === "SELLER"
              ? `Anda tergabung sebagai ${user.active_shop_role}. Kelola produk, pesanan, chat, dan tim toko di Seller Center.`
              : "Buka toko gratis, kelola inventaris, undang admin katalog/gudang/chat, dan terima pembayaran escrow."}
          </p>
          <Button
            size="sm"
            variant={user.role === "SELLER" ? "primary" : "outline"}
            onClick={() => navigate(user.role === "SELLER" ? "/seller" : "/open-shop")}
            className="w-full"
          >
            {user.role === "SELLER" ? "Buka Seller Center" : "Daftar & Buka Toko"}
          </Button>
        </Card>
      </aside>

      {/* Right Main Panel */}
      <div className="lg:col-span-8 space-y-4">
        {activeTab === "bio" && (
          <Card className="p-6 space-y-5">
            <div className="border-b border-stone-100 pb-4">
              <h2 className="text-base font-bold text-stone-950">Biodata &amp; Keamanan Akun</h2>
              <p className="mt-0.5 text-xs text-stone-500">Informasi identitas akun publik NusaMart Anda.</p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
              <div className="rounded-xl border border-stone-200 p-3.5">
                <div className="text-stone-500">User ID</div>
                <div className="mt-1 font-mono font-semibold text-stone-900">{user.id}</div>
              </div>
              <div className="rounded-xl border border-stone-200 p-3.5">
                <div className="text-stone-500">Email Terverifikasi</div>
                <div className="mt-1 font-semibold text-stone-900">{user.email}</div>
              </div>
              <div className="rounded-xl border border-stone-200 p-3.5">
                <div className="text-stone-500">Nama Lengkap</div>
                <div className="mt-1 font-semibold text-stone-900">{user.name}</div>
              </div>
              <div className="rounded-xl border border-stone-200 p-3.5">
                <div className="text-stone-500">Status Keamanan</div>
                <div className="mt-1 flex items-center gap-1.5 font-semibold text-emerald-700">
                  <Shield className="h-3.5 w-3.5" />
                  <span>{user.status ?? "ACTIVE"} · JWT Public Audience</span>
                </div>
              </div>
            </div>

            {user.permissions && user.permissions.length > 0 && (
              <div className="space-y-2 border-t border-stone-100 pt-4">
                <div className="text-xs font-semibold text-stone-700">Hak Akses Aktif (Scopes)</div>
                <div className="flex flex-wrap gap-1.5">
                  {user.permissions.map((perm) => (
                    <span
                      key={perm}
                      className="rounded-md border border-stone-200 bg-stone-50 px-2 py-0.5 font-mono text-[11px] text-stone-700"
                    >
                      {perm}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </Card>
        )}

        {activeTab === "addresses" && (
          <Card className="p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-stone-100 pb-4">
              <div>
                <h2 className="text-base font-bold text-stone-950">Daftar Alamat Pengiriman</h2>
                <p className="mt-0.5 text-xs text-stone-500">Atur alamat tujuan untuk pengiriman paket Anda.</p>
              </div>
              <Button size="sm" variant="outline" onClick={() => setShowAddAddr((v) => !v)}>
                {showAddAddr ? "Tutup" : "+ Tambah Alamat"}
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
                      phone: "0812-8890-1234",
                      detail: detail.trim(),
                      isPrimary: false,
                    },
                  ]);
                  setLabel("");
                  setDetail("");
                  setShowAddAddr(false);
                }}
                className="rounded-xl border border-stone-200 bg-stone-50 p-4 space-y-3"
              >
                <Input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Label alamat (mis. Apartemen / Rumah Orang Tua)" required />
                <Input value={detail} onChange={(e) => setDetail(e.target.value)} placeholder="Alamat lengkap beserta kode pos" required />
                <div className="flex justify-end">
                  <Button type="submit" size="sm">Simpan Alamat</Button>
                </div>
              </form>
            )}

            <div className="space-y-3">
              {addresses.map((a) => (
                <div
                  key={a.id}
                  className={`rounded-xl border p-4 text-xs ${
                    a.isPrimary ? "border-emerald-300 bg-emerald-50/40" : "border-stone-200"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-stone-950">{a.label}</span>
                      {a.isPrimary && <Badge variant="success">Utama</Badge>}
                    </div>
                    {!a.isPrimary && (
                      <button
                        type="button"
                        onClick={() =>
                          setAddresses((prev) => prev.map((x) => ({ ...x, isPrimary: x.id === a.id })))
                        }
                        className="font-semibold text-emerald-700 hover:underline cursor-pointer"
                      >
                        Jadikan Utama
                      </button>
                    )}
                  </div>
                  <div className="mt-1 font-medium text-stone-800">{a.recipient} · {a.phone}</div>
                  <p className="mt-0.5 text-stone-600">{a.detail}</p>
                </div>
              ))}
            </div>
          </Card>
        )}

        {activeTab === "wishlist" && (
          <Card className="p-6 space-y-4">
            <div className="border-b border-stone-100 pb-4">
              <h2 className="text-base font-bold text-stone-950">Wishlist Saya ({wishedProducts.length})</h2>
              <p className="mt-0.5 text-xs text-stone-500">Produk yang Anda simpan dari katalog NusaMart.</p>
            </div>
            {wishedProducts.length === 0 ? (
              <div className="py-8 text-center text-xs text-stone-500">
                Belum ada produk di wishlist. Klik ikon hati pada produk di Beranda untuk menyimpan.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {wishedProducts.map((p) => (
                  <div key={p.id} className="rounded-xl border border-stone-200 p-4 flex flex-col justify-between gap-3">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-medium text-stone-500">{p.category}</span>
                        <button
                          type="button"
                          onClick={() => onToggleWishlist(p.id)}
                          className="text-[11px] text-rose-700 hover:underline cursor-pointer"
                        >
                          Hapus
                        </button>
                      </div>
                      <div className="mt-1 text-sm font-bold text-stone-950">{p.name}</div>
                      <div className="mt-1 text-sm font-extrabold text-emerald-800">{formatIDR(p.price_idr)}</div>
                    </div>
                    <Button size="sm" onClick={() => onAddToCart(p)}>+ Keranjang</Button>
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
