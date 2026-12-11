import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  Bell,
  Heart,
  LogOut,
  MapPin,
  ReceiptText,
  Search,
  ShoppingCart,
  Store,
  User as UserIcon,
} from "lucide-react";
import type { Order, User } from "../../domain/types";

interface NavbarProps {
  user: User;
  displayName: string;
  primaryCity: string;
  search: string;
  cartCount: number;
  orders: Order[];
  wishlistCount: number;
  profileIncompleteCount: number;
  onSearchChange: (val: string) => void;
  onOpenCart: () => void;
  onLogout: () => void;
}

const ORDER_STATUS_TEXT: Record<Order["status"], string> = {
  PENDING_PAYMENT: "Menunggu pembayaran",
  PROCESSING: "Sedang diproses penjual",
  SHIPPED: "Sedang dikirim",
  DELIVERED: "Pesanan tiba",
  COMPLETED: "Pesanan selesai",
  CANCELLED: "Pesanan dibatalkan",
  DISPUTED: "Dalam peninjauan komplain",
};

export function Navbar({
  user,
  displayName,
  primaryCity,
  search,
  cartCount,
  orders,
  wishlistCount,
  profileIncompleteCount,
  onSearchChange,
  onOpenCart,
  onLogout,
}: NavbarProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
        setNotifOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const initials = (displayName || user.name)
    .split(" ")
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() ?? "")
    .join("");

  const isSeller = user.role === "SELLER";
  const activeOrders = orders.filter((o) => o.status !== "COMPLETED" && o.status !== "CANCELLED");

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (location.pathname !== "/") {
      navigate("/");
    }
  };

  return (
    <header className="sticky top-0 z-30 border-b border-[#E5E7EB] bg-white" ref={menuRef}>
      {/* Slim address & seller shortcut strip */}
      <div className="border-b border-[#F3F4F6] bg-[#F9FAFB] text-[11px] text-[#4B5563]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-1.5 sm:px-6">
          <Link
            to="/profile?section=addresses"
            className="flex min-w-0 items-center gap-1.5 hover:text-[#111827] transition-colors"
          >
            <MapPin aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-[#00AA5B]" />
            {primaryCity ? (
              <span className="truncate">
                Dikirim ke <strong className="font-semibold text-[#111827]">{primaryCity}</strong>
              </span>
            ) : (
              <span className="truncate text-[#6B7280]">
                Tambah alamat pengiriman
              </span>
            )}
          </Link>
          <div className="flex shrink-0 items-center gap-4">
            {isSeller && (
              <Link to="/seller" className="font-semibold text-[#008A48] hover:underline">
                Seller Center
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Main Header Row — NO secondary tab strip */}
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <NavLink to="/" className="shrink-0 text-xl font-extrabold tracking-tight text-[#00AA5B]">
          nusamart
        </NavLink>

        {/* Search Bar */}
        <form onSubmit={handleSearchSubmit} className="order-3 relative w-full md:order-2 md:max-w-xl md:flex-1">
          <label htmlFor="catalog-search" className="sr-only">
            Cari produk
          </label>
          <Search aria-hidden="true" className="pointer-events-none absolute left-3.5 top-2.5 h-4 w-4 text-[#98A2B3]" />
          <input
            id="catalog-search"
            value={search}
            onChange={(e) => {
              onSearchChange(e.target.value);
              if (location.pathname !== "/" && e.target.value.trim().length > 0) {
                navigate("/");
              }
            }}
            placeholder="Cari produk di NusaMart..."
            className="h-9 w-full rounded-lg border border-[#D0D5DD] bg-white pl-10 pr-4 text-sm text-[#111827] placeholder:text-[#98A2B3] transition-colors focus:border-[#00AA5B] focus:outline-none"
          />
        </form>

        {/* Right Action Icons: Favorit, Notif, Cart, Transaksi | Profile Dropdown */}
        <div className="order-2 flex items-center gap-1 md:order-3">
          <NavLink
            to="/wishlist"
            aria-label={`Favorit (${wishlistCount})`}
            title="Favorit"
            className={({ isActive }) =>
              `relative flex h-9 w-9 items-center justify-center rounded-full transition-colors ${
                isActive
                  ? "bg-[#FEF2F2] text-[#E11D48]"
                  : "text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#111827]"
              }`
            }
          >
            <Heart className="h-[18px] w-[18px]" />
            {wishlistCount > 0 && (
              <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#E11D48] px-1 text-[10px] font-bold text-white">
                {wishlistCount}
              </span>
            )}
          </NavLink>

          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setNotifOpen((v) => !v);
                setProfileOpen(false);
              }}
              aria-label="Notifikasi"
              title="Notifikasi"
              className={`relative flex h-9 w-9 items-center justify-center rounded-full transition-colors ${
                notifOpen
                  ? "bg-[#F3F4F6] text-[#111827]"
                  : "text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#111827]"
              }`}
            >
              <Bell className="h-[18px] w-[18px]" />
              {activeOrders.length > 0 && (
                <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-[#00AA5B]" />
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 rounded-xl border border-[#E5E7EB] bg-white shadow-xl z-40 overflow-hidden">
                <div className="flex items-center justify-between border-b border-[#F3F4F6] px-4 py-2.5">
                  <span className="text-xs font-bold text-[#111827]">Notifikasi</span>
                  {orders.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setNotifOpen(false);
                        navigate("/orders");
                      }}
                      className="text-[11px] font-semibold text-[#008A48] hover:underline"
                    >
                      Lihat transaksi
                    </button>
                  )}
                </div>
                {orders.length === 0 ? (
                  <p className="px-4 py-6 text-center text-xs text-[#6B7280]">Belum ada notifikasi.</p>
                ) : (
                  <ul className="max-h-72 divide-y divide-[#F3F4F6] overflow-y-auto">
                    {orders.slice(0, 5).map((o) => (
                      <li key={o.id}>
                        <button
                          type="button"
                          onClick={() => {
                            setNotifOpen(false);
                            navigate("/orders");
                          }}
                          className="flex w-full flex-col gap-0.5 px-4 py-2.5 text-left hover:bg-[#F9FAFB]"
                        >
                          <span className="text-xs font-semibold text-[#111827]">
                            {ORDER_STATUS_TEXT[o.status] ?? o.status}
                          </span>
                          <span className="truncate text-[11px] text-[#6B7280]">
                            {o.product_name} · {o.id}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`Keranjang (${cartCount})`}
            title="Keranjang"
            className="relative flex h-9 w-9 items-center justify-center rounded-full text-[#4B5563] transition-colors hover:bg-[#F3F4F6] hover:text-[#111827]"
          >
            <ShoppingCart className="h-[18px] w-[18px]" />
            {cartCount > 0 && (
              <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#00AA5B] px-1 text-[10px] font-bold text-white">
                {cartCount}
              </span>
            )}
          </button>

          <NavLink
            to="/orders"
            aria-label={`Transaksi (${orders.length})`}
            title="Daftar Transaksi"
            className={({ isActive }) =>
              `relative flex h-9 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold transition-colors ${
                isActive
                  ? "bg-[#EBFBF3] text-[#008A48]"
                  : "text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#111827]"
              }`
            }
          >
            <ReceiptText className="h-[18px] w-[18px]" />
            <span className="hidden lg:inline">Transaksi</span>
            {activeOrders.length > 0 && (
              <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-[#111827] px-1 text-[10px] font-bold text-white">
                {activeOrders.length}
              </span>
            )}
          </NavLink>

          <span className="mx-1.5 h-5 w-px bg-[#E5E7EB]" aria-hidden="true" />

          {/* Circular Profile Avatar Dropdown (Transaksi & Wishlist already in Navbar) */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setProfileOpen((v) => !v);
                setNotifOpen(false);
              }}
              aria-label="Menu profil"
              title={displayName || user.name}
              className="relative flex h-9 w-9 items-center justify-center rounded-full bg-[#111827] text-xs font-bold text-white ring-2 ring-transparent transition-all hover:ring-[#00AA5B]/40"
            >
              {initials || "U"}
              {profileIncompleteCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#F59E0B]" />
              )}
            </button>

            {profileOpen && (
              <div className="absolute right-0 mt-2 w-60 rounded-xl border border-[#E5E7EB] bg-white py-1.5 shadow-xl z-40">
                <div className="border-b border-[#F3F4F6] px-4 py-2.5">
                  <div className="truncate text-xs font-bold text-[#111827]">{displayName || user.name}</div>
                  <div className="truncate text-[11px] text-[#6B7280]">{user.email}</div>
                </div>

                <div className="py-1 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate("/profile");
                    }}
                    className="flex w-full items-center justify-between px-4 py-2 text-[#374151] hover:bg-[#F9FAFB]"
                  >
                    <span className="flex items-center gap-2.5">
                      <UserIcon className="h-4 w-4 text-[#6B7280]" />
                      <span>Profil Saya</span>
                    </span>
                    {profileIncompleteCount > 0 && (
                      <span className="rounded bg-[#FEF3C7] px-1.5 py-0.5 text-[10px] font-semibold text-[#B45309]">
                        Lengkapi
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate("/profile?section=addresses");
                    }}
                    className="flex w-full items-center gap-2.5 px-4 py-2 text-[#374151] hover:bg-[#F9FAFB]"
                  >
                    <MapPin className="h-4 w-4 text-[#6B7280]" />
                    <span>Daftar Alamat</span>
                  </button>
                </div>

                <div className="border-t border-[#F3F4F6] py-1 text-xs">
                  {isSeller ? (
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        navigate("/seller");
                      }}
                      className="flex w-full items-center gap-2.5 px-4 py-2 font-semibold text-[#008A48] hover:bg-[#EBFBF3]"
                    >
                      <Store className="h-4 w-4" />
                      <span>Seller Center</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        navigate("/open-shop");
                      }}
                      className="flex w-full items-center gap-2.5 px-4 py-2 text-[#374151] hover:bg-[#F9FAFB]"
                    >
                      <Store className="h-4 w-4 text-[#00AA5B]" />
                      <span>Buka Toko</span>
                    </button>
                  )}
                </div>

                <div className="border-t border-[#F3F4F6] pt-1 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      onLogout();
                    }}
                    className="flex w-full items-center gap-2.5 px-4 py-2 text-[#B91C1C] hover:bg-[#FEF2F2]"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>Keluar</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
