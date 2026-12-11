import { NavLink } from "react-router-dom";
import { LogOut, Search, ShoppingBag } from "lucide-react";
import type { User } from "../../domain/types";
import { Badge, Button, Input } from "../ui/primitives";

interface NavbarProps {
  user: User;
  search: string;
  cartCount: number;
  orderCount: number;
  onSearchChange: (val: string) => void;
  onOpenCart: () => void;
  onLogout: () => void;
}

export function Navbar({
  user,
  search,
  cartCount,
  orderCount,
  onSearchChange,
  onOpenCart,
  onLogout,
}: NavbarProps) {
  const links = [
    { to: "/", label: "Beranda", end: true },
    { to: "/orders", label: `Pesanan (${orderCount})`, end: false },
    { to: "/mitra", label: user.role === "SELLER" ? "Seller Center" : "Buka Toko", end: false },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-stone-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <NavLink to="/" className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-700 text-xs font-bold text-white">
            NM
          </span>
          <span className="text-base font-bold tracking-tight text-stone-950">NusaMart</span>
        </NavLink>

        <div className="order-3 relative w-full md:order-2 md:max-w-md md:flex-1">
          <label htmlFor="catalog-search" className="sr-only">
            Cari produk di NusaMart
          </label>
          <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-stone-500" />
          <Input
            id="catalog-search"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Cari produk di NusaMart..."
            className="pl-9 bg-stone-50"
          />
        </div>

        <div className="order-2 flex items-center gap-2 md:order-3">
          <Button variant="outline" size="sm" onClick={onOpenCart} aria-label={`Buka keranjang (${cartCount} item)`}>
            <ShoppingBag aria-hidden="true" className="h-4 w-4" />
            <span className="hidden sm:inline">Keranjang</span>
            {cartCount > 0 && (
              <span className="rounded-md bg-emerald-700 px-1.5 py-0.5 text-[11px] font-bold text-white">
                {cartCount}
              </span>
            )}
          </Button>

          <div className="hidden sm:flex items-center gap-2 rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1.5 text-xs">
            <span className="max-w-[140px] truncate font-semibold text-stone-900">{user.shop_name || user.name}</span>
            <Badge variant={user.role === "SELLER" ? "success" : "neutral"}>
              {user.active_shop_role ?? user.role}
            </Badge>
          </div>

          <Button variant="ghost" size="icon" onClick={onLogout} aria-label="Keluar dari akun">
            <LogOut aria-hidden="true" className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <nav aria-label="Navigasi utama" className="border-t border-stone-100 bg-white">
        <div className="mx-auto flex max-w-6xl items-center gap-1 px-4 sm:px-6 overflow-x-auto">
          {links.map(({ to, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `inline-flex min-h-11 items-center border-b-2 px-3 text-xs font-semibold whitespace-nowrap transition-colors ${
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
