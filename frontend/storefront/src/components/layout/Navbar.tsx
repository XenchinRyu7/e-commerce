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
  ShoppingBag,
  Store,
  User as UserIcon,
} from "lucide-react";
import type { User } from "../../domain/types";
import { Badge, Button, Input } from "../ui/primitives";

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
    <header className="sticky top-0 z-30 border-b border-stone-200 bg-white shadow-2xs" ref={menuRef}>
      {/* Slim marketplace utility bar */}
      <div className="border-b border-stone-100 bg-stone-50 text-[11px] text-stone-600">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-1.5 sm:px-6">
          <div className="flex items-center gap-1.5 truncate">
            <MapPin aria-hidden="true" className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
            <span>
              Dikirim ke <strong className="text-stone-900">Jakarta Selatan</strong>
            </span>
            <span className="hidden md:inline text-stone-400">·</span>
            <span className="hidden md:inline">Proteksi Escrow 100% Aman</span>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <Link to="/orders" className="hover:text-emerald-700 transition-colors">
              Lacak Pesanan
            </Link>
            {isSeller && (
              <Link to="/seller" className="font-semibold text-emerald-700 hover:underline">
                NusaMart Seller
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Main marketplace header */}
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <NavLink to="/" className="flex items-center gap-2.5 shrink-0">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-700 text-xs font-extrabold tracking-tight text-white">
            NM
          </span>
          <div className="leading-tight">
            <span className="block text-base font-extrabold tracking-tight text-emerald-800">NusaMart</span>
            <span className="hidden sm:block text-[10px] font-medium text-stone-500">Marketplace Nusantara</span>
          </div>
        </NavLink>

        {/* Search input */}
        <div className="order-3 relative w-full md:order-2 md:max-w-lg md:flex-1">
          <label htmlFor="catalog-search" className="sr-only">
            Cari produk di NusaMart
          </label>
          <Search aria-hidden="true" className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-stone-400" />
          <Input
            id="catalog-search"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Cari keyboard, charger GaN, desk mat..."
            className="pl-10 bg-stone-50 border-stone-200 focus:bg-white"
          />
        </div>

        {/* Right utility actions + Profile menu */}
        <div className="order-2 flex items-center gap-1.5 sm:gap-2 md:order-3">
          {/* Wishlist shortcut */}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/profile?tab=wishlist")}
            aria-label={`Wishlist (${wishlistCount})`}
            className="relative"
          >
            <Heart aria-hidden="true" className="h-4 w-4 text-stone-700" />
            {wishlistCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                {wishlistCount}
              </span>
            )}
          </Button>

          {/* Notifications dropdown */}
          <div className="relative">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => {
                setNotifOpen((v) => !v);
                setProfileOpen(false);
              }}
              aria-label="Notifikasi"
              className="relative"
            >
              <Bell aria-hidden="true" className="h-4 w-4 text-stone-700" />
              {orderCount > 0 && (
                <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-emerald-600" />
              )}
            </Button>
            {notifOpen && (
              <div className="absolute right-0 mt-2 w-72 rounded-xl border border-stone-200 bg-white p-3 shadow-lg z-40">
                <div className="mb-2 flex items-center justify-between border-b border-stone-100 pb-2">
                  <span className="text-xs font-bold text-stone-900">Notifikasi</span>
                  <Badge variant="success">Aktif</Badge>
                </div>
                <div className="space-y-2 text-xs">
                  <div className="rounded-lg bg-stone-50 p-2.5">
                    <div className="font-semibold text-stone-900">Promo 12.12 Harbolnas</div>
                    <p className="mt-0.5 text-stone-600">Gratis ongkir seluruh Indonesia untuk produk Official Store.</p>
                  </div>
                  <div className="rounded-lg bg-stone-50 p-2.5">
                    <div className="font-semibold text-stone-900">Status Pesanan ({orderCount})</div>
                    <p className="mt-0.5 text-stone-600">Pantau pembayaran escrow &amp; resi pengiriman Anda di menu Pesanan.</p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Cart button */}
          <Button
            variant="ghost"
            size="icon"
            onClick={onOpenCart}
            aria-label={`Buka keranjang (${cartCount} item)`}
            className="relative"
          >
            <ShoppingBag aria-hidden="true" className="h-4 w-4 text-stone-700" />
            {cartCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald-700 px-1 text-[10px] font-bold text-white">
                {cartCount}
              </span>
            )}
          </Button>

          <span className="hidden sm:block h-6 w-px bg-stone-200 mx-1" aria-hidden="true" />

          {/* Profile dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setProfileOpen((v) => !v);
                setNotifOpen(false);
              }}
              className="flex items-center gap-2 rounded-xl border border-stone-200 bg-stone-50 px-2.5 py-1.5 text-left transition-colors hover:border-stone-300 hover:bg-stone-100 cursor-pointer"
            >
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-emerald-700 text-[11px] font-bold text-white">
                {initials || "U"}
              </span>
              <div className="hidden sm:block max-w-[130px] leading-tight">
                <div className="truncate text-xs font-semibold text-stone-900">{user.name}</div>
                <div className="truncate text-[10px] font-medium text-stone-500">
                  {user.active_shop_role ?? "Member NusaMart"}
                </div>
              </div>
              <ChevronDown aria-hidden="true" className="h-3.5 w-3.5 text-stone-500" />
            </button>

            {profileOpen && (
              <div className="absolute right-0 mt-2 w-64 rounded-xl border border-stone-200 bg-white py-2 shadow-xl z-40">
                <div className="border-b border-stone-100 px-4 py-2.5">
                  <div className="text-xs font-bold text-stone-950 truncate">{user.name}</div>
                  <div className="text-[11px] text-stone-500 truncate">{user.email}</div>
                  <div className="mt-1.5 flex items-center gap-1.5">
                    <Badge variant={isSeller ? "success" : "neutral"}>
                      {user.active_shop_role ?? user.role}
                    </Badge>
                    {user.shop_name && (
                      <span className="truncate text-[10px] font-medium text-stone-600">{user.shop_name}</span>
                    )}
                  </div>
                </div>

                <div className="py-1 text-xs">
                  <button
                    type="button"
                    onClick={() => { setProfileOpen(false); navigate("/profile"); }}
                    className="flex w-full items-center gap-2.5 px-4 py-2 text-stone-700 hover:bg-stone-50 cursor-pointer"
                  >
                    <UserIcon className="h-4 w-4 text-stone-500" />
                    <span>Profil &amp; Akun Saya</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setProfileOpen(false); navigate("/orders"); }}
                    className="flex w-full items-center justify-between px-4 py-2 text-stone-700 hover:bg-stone-50 cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5">
                      <Package className="h-4 w-4 text-stone-500" />
                      <span>Pesanan Saya</span>
                    </span>
                    {orderCount > 0 && <Badge variant="neutral">{orderCount}</Badge>}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setProfileOpen(false); navigate("/profile?tab=wishlist"); }}
                    className="flex w-full items-center justify-between px-4 py-2 text-stone-700 hover:bg-stone-50 cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5">
                      <Heart className="h-4 w-4 text-stone-500" />
                      <span>Wishlist</span>
                    </span>
                    {wishlistCount > 0 && <Badge variant="neutral">{wishlistCount}</Badge>}
                  </button>
                </div>

                <div className="border-t border-stone-100 py-1 text-xs">
                  {isSeller ? (
                    <button
                      type="button"
                      onClick={() => { setProfileOpen(false); navigate("/seller"); }}
                      className="flex w-full items-center gap-2.5 px-4 py-2 font-semibold text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                    >
                      <Store className="h-4 w-4" />
                      <span>Masuk Seller Center</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => { setProfileOpen(false); navigate("/open-shop"); }}
                      className="flex w-full items-center gap-2.5 px-4 py-2 text-stone-700 hover:bg-stone-50 cursor-pointer"
                    >
                      <Store className="h-4 w-4 text-emerald-700" />
                      <span>Mulai Berjualan</span>
                    </button>
                  )}
                </div>

                <div className="border-t border-stone-100 pt-1 text-xs">
                  <button
                    type="button"
                    onClick={() => { setProfileOpen(false); onLogout(); }}
                    className="flex w-full items-center gap-2.5 px-4 py-2 text-red-700 hover:bg-red-50 cursor-pointer"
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

      {/* Clean buyer navigation strip (no explicit Buka Toko tab here) */}
      <nav aria-label="Navigasi utama" className="border-t border-stone-100 bg-white">
        <div className="mx-auto flex max-w-6xl items-center gap-1 px-4 sm:px-6 overflow-x-auto">
          {[
            { to: "/", label: "Beranda", end: true },
            { to: "/orders", label: `Transaksi (${orderCount})`, end: false },
            { to: "/profile", label: "Akun & Profil", end: false },
          ].map(({ to, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `inline-flex min-h-10 items-center border-b-2 px-3 text-xs font-semibold whitespace-nowrap transition-colors ${
                  isActive
                    ? "border-emerald-700 text-emerald-800"
                    : "border-transparent text-stone-600 hover:text-stone-950"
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
