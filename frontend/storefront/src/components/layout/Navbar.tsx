import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  Bell,
  ChevronDown,
  Heart,
  LogOut,
  MapPin,
  Package,
  Search,
  ShoppingCart,
  Store,
  User as UserIcon,
} from "lucide-react";
import type { User } from "../../domain/types";
import { Badge } from "../ui/primitives";

interface NavbarProps {
  user: User;
  search: string;
  cartCount: number;
  orderCount: number;
  wishlistCount: number;
  onSearchChange: (val: string) => void;
  onOpenCart: () => void;
  onLogout: () => void;
}

export function Navbar({
  user,
  search,
  cartCount,
  orderCount,
  wishlistCount,
  onSearchChange,
  onOpenCart,
  onLogout,
}: NavbarProps) {
  const navigate = useNavigate();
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

  const initials = user.name
    .split(" ")
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() ?? "")
    .join("");

  const isSeller = user.role === "SELLER";

  return (
    <header className="sticky top-0 z-30 border-b border-[#E5E7EB] bg-white" ref={menuRef}>
      {/* Slim Tokopedia-style top bar */}
      <div className="bg-[#F4F5F7] text-[11px] text-[#4B5563]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-1.5 sm:px-6">
          <div className="flex items-center gap-1.5 truncate">
            <MapPin aria-hidden="true" className="h-3.5 w-3.5 text-[#00AA5B] shrink-0" />
            <span>
              Dikirim ke <strong className="font-semibold text-[#111827]">Jakarta Selatan</strong>
            </span>
          </div>
          <div className="flex items-center gap-4 shrink-0">
            <Link to="/orders" className="hover:text-[#00AA5B] transition-colors">
              Status Pesanan
            </Link>
            {isSeller && (
              <Link to="/seller" className="font-semibold text-[#008A48] hover:underline">
                NusaMart Seller
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Main Header Row */}
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <NavLink to="/" className="flex items-center gap-2 shrink-0">
          <span className="text-xl font-extrabold tracking-tight text-[#00AA5B]">nusamart</span>
        </NavLink>

        {/* Search Bar */}
        <div className="order-3 relative w-full md:order-2 md:max-w-xl md:flex-1">
          <label htmlFor="catalog-search" className="sr-only">
            Cari produk di NusaMart
          </label>
          <Search aria-hidden="true" className="pointer-events-none absolute left-3.5 top-2.5 h-4 w-4 text-[#98A2B3]" />
          <input
            id="catalog-search"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Cari di NusaMart"
            className="h-9 w-full rounded-lg border border-[#D0D5DD] bg-white pl-10 pr-4 text-sm text-[#111827] placeholder:text-[#98A2B3] transition-colors focus:border-[#00AA5B] focus:outline-none"
          />
        </div>

        {/* Right Icons + Profile Dropdown */}
        <div className="order-2 flex items-center gap-1 sm:gap-1.5 md:order-3">
          <button
            type="button"
            onClick={() => navigate("/profile?tab=wishlist")}
            aria-label={`Wishlist (${wishlistCount})`}
            className="relative flex h-9 w-9 items-center justify-center rounded-lg text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#111827]"
          >
            <Heart className="h-[18px] w-[18px]" />
            {wishlistCount > 0 && (
              <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#E11D48] px-1 text-[10px] font-bold text-white">
                {wishlistCount}
              </span>
            )}
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setNotifOpen((v) => !v);
                setProfileOpen(false);
              }}
              aria-label="Notifikasi"
              className="relative flex h-9 w-9 items-center justify-center rounded-lg text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#111827]"
            >
              <Bell className="h-[18px] w-[18px]" />
              {orderCount > 0 && <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-[#00AA5B]" />}
            </button>
            {notifOpen && (
              <div className="absolute right-0 mt-2 w-72 rounded-xl border border-[#E5E7EB] bg-white p-3 shadow-lg z-40">
                <div className="mb-2 flex items-center justify-between border-b border-[#F3F4F6] pb-2">
                  <span className="text-xs font-bold text-[#111827]">Notifikasi</span>
                  <span className="text-[11px] font-medium text-[#008A48]">{orderCount} transaksi</span>
                </div>
                <div className="space-y-2 text-xs text-[#4B5563]">
                  <div className="rounded-lg bg-[#F9FAFB] p-2.5">
                    <div className="font-semibold text-[#111827]">Proteksi Escrow Aktif</div>
                    <p className="mt-0.5">Dana transaksi ditahan hingga Anda konfirmasi penerimaan barang.</p>
                  </div>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`Buka keranjang (${cartCount} item)`}
            className="relative flex h-9 w-9 items-center justify-center rounded-lg text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#111827]"
          >
            <ShoppingCart className="h-[18px] w-[18px]" />
            {cartCount > 0 && (
              <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#00AA5B] px-1 text-[10px] font-bold text-white">
                {cartCount}
              </span>
            )}
          </button>

          <span className="hidden sm:block h-5 w-px bg-[#E5E7EB] mx-1.5" aria-hidden="true" />

          {/* Profile Trigger */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setProfileOpen((v) => !v);
                setNotifOpen(false);
              }}
              className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-[#F3F4F6]"
            >
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#111827] text-[11px] font-bold text-white">
                {initials || "U"}
              </span>
              <span className="hidden sm:block max-w-[116px] truncate text-xs font-semibold text-[#1F2937]">
                {user.name}
              </span>
              <ChevronDown aria-hidden="true" className="h-3.5 w-3.5 text-[#6B7280]" />
            </button>

            {profileOpen && (
              <div className="absolute right-0 mt-2 w-64 rounded-xl border border-[#E5E7EB] bg-white py-2 shadow-xl z-40">
                <div className="border-b border-[#F3F4F6] px-4 py-2.5">
                  <div className="text-xs font-bold text-[#111827] truncate">{user.name}</div>
                  <div className="text-[11px] text-[#6B7280] truncate">{user.email}</div>
                  <div className="mt-1.5 flex items-center gap-1.5">
                    <Badge variant={isSeller ? "success" : "neutral"}>
                      {user.active_shop_role ?? user.role}
                    </Badge>
                  </div>
                </div>

                <div className="py-1 text-xs">
                  <button
                    type="button"
                    onClick={() => { setProfileOpen(false); navigate("/profile"); }}
                    className="flex w-full items-center gap-2.5 px-4 py-2 text-[#374151] hover:bg-[#F9FAFB]"
                  >
                    <UserIcon className="h-4 w-4 text-[#6B7280]" />
                    <span>Profil &amp; Pengaturan Akun</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setProfileOpen(false); navigate("/orders"); }}
                    className="flex w-full items-center justify-between px-4 py-2 text-[#374151] hover:bg-[#F9FAFB]"
                  >
                    <span className="flex items-center gap-2.5">
                      <Package className="h-4 w-4 text-[#6B7280]" />
                      <span>Daftar Transaksi</span>
                    </span>
                    {orderCount > 0 && <span className="font-semibold text-[#008A48]">{orderCount}</span>}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setProfileOpen(false); navigate("/profile?tab=wishlist"); }}
                    className="flex w-full items-center justify-between px-4 py-2 text-[#374151] hover:bg-[#F9FAFB]"
                  >
                    <span className="flex items-center gap-2.5">
                      <Heart className="h-4 w-4 text-[#6B7280]" />
                      <span>Wishlist</span>
                    </span>
                    {wishlistCount > 0 && <span className="font-semibold text-[#374151]">{wishlistCount}</span>}
                  </button>
                </div>

                <div className="border-t border-[#F3F4F6] py-1 text-xs">
                  {isSeller ? (
                    <button
                      type="button"
                      onClick={() => { setProfileOpen(false); navigate("/seller"); }}
                      className="flex w-full items-center gap-2.5 px-4 py-2 font-semibold text-[#008A48] hover:bg-[#EBFBF3]"
                    >
                      <Store className="h-4 w-4" />
                      <span>Buka Seller Center</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => { setProfileOpen(false); navigate("/open-shop"); }}
                      className="flex w-full items-center gap-2.5 px-4 py-2 text-[#374151] hover:bg-[#F9FAFB]"
                    >
                      <Store className="h-4 w-4 text-[#00AA5B]" />
                      <span>Mulai Berjualan</span>
                    </button>
                  )}
                </div>

                <div className="border-t border-[#F3F4F6] pt-1 text-xs">
                  <button
                    type="button"
                    onClick={() => { setProfileOpen(false); onLogout(); }}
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

      {/* Minimal Secondary Nav */}
      <nav aria-label="Navigasi utama" className="border-t border-[#F3F4F6] bg-white">
        <div className="mx-auto flex max-w-6xl items-center gap-5 px-4 sm:px-6 overflow-x-auto">
          {[
            { to: "/", label: "Beranda", end: true },
            { to: "/orders", label: `Transaksi (${orderCount})`, end: false },
            { to: "/profile", label: "Akun Saya", end: false },
          ].map(({ to, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `inline-flex h-10 items-center border-b-2 text-xs font-semibold whitespace-nowrap transition-colors ${
                  isActive
                    ? "border-[#00AA5B] text-[#008A48]"
                    : "border-transparent text-[#6B7280] hover:text-[#111827]"
                }`
              }
            >
              {label}
            </NavLink>
          ))}
        </div>
      </nav>
    </header>
  );
}
