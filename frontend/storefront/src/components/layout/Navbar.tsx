import { NavLink } from "react-router-dom";
import { LogOut, Package, Plus, Search, ShieldAlert, ShoppingBag, Store } from "lucide-react";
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
    { to: "/", label: "Beranda", icon: Store, end: true },
    { to: "/orders", label: `Pesanan (${orderCount})`, icon: Package, end: false },
    {
      to: "/mitra",
      label: user.role === "MITRA" ? "Mitra Studio" : "Buka Toko",
      icon: Plus,
      end: false,
    },
    ...(user.role === "ADMIN" ? [{ to: "/admin", label: "Admin Console", icon: ShieldAlert, end: false }] : []),
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <NavLink to="/" className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-emerald-600 text-white">
            <Store className="h-4 w-4" />
          </div>
          <span className="text-sm font-bold tracking-tight text-zinc-900">NusaMart</span>
        </NavLink>

        <div className="relative hidden max-w-md flex-1 md:block">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-zinc-400" />
          <Input
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Cari produk di NusaMart..."
            className="pl-8 bg-zinc-50 border-zinc-200"
          />
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={onOpenCart}>
            <ShoppingBag className="h-4 w-4" />
            <span className="hidden sm:inline">Keranjang</span>
            {cartCount > 0 && (
              <span className="rounded-full bg-emerald-600 px-1.5 text-[10px] font-semibold text-white">
                {cartCount}
              </span>
            )}
          </Button>

          <div className="flex items-center gap-2 rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-xs">
            <span className="font-medium text-zinc-900">{user.shop_name || user.name}</span>
            <Badge variant="outline">{user.role}</Badge>
          </div>

          <Button variant="ghost" size="icon" onClick={onLogout} title="Keluar">
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <nav className="mx-auto flex max-w-6xl items-center gap-6 px-4 sm:px-6">
        {links.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex items-center gap-1.5 border-b-2 py-2.5 text-xs font-medium transition-colors ${
                isActive
                  ? "border-emerald-600 text-emerald-700"
                  : "border-transparent text-zinc-500 hover:text-zinc-900"
              }`
            }
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </NavLink>
        ))}
      </nav>
    </header>
  );
}
