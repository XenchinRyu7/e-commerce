import React, { useEffect, useMemo, useRef, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  Activity,
  KeyRound,
  Landmark,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  RefreshCw,
  ScrollText,
  Search,
  ShieldAlert,
  ShieldCheck,
  Tags,
  Truck,
  X,
  type LucideIcon,
} from "lucide-react";
import type { Staff, StaffRole } from "../../domain/types";
import { STAFF_ROLE_LABEL } from "../../utils/labels";

interface ConsoleShellProps {
  staff: Staff;
  refreshing: boolean;
  lastSyncedAt?: Date | null;
  badges?: Record<string, number>;
  onRefresh: () => void;
  onLogout: () => void;
  children: React.ReactNode;
}

export const ROLE_HOME_ROUTE: Record<StaffRole, string> = {
  SUPER_ADMIN: "/",
  CS_AGENT: "/orders",
  TRUST_SAFETY: "/moderation",
  FRAUD_RISK: "/fraud",
  FINANCE_OPS: "/finance",
  CATEGORY_MERCH: "/merchandising",
  LOGISTICS_OPS: "/logistics",
};

interface NavItem {
  to: string;
  text: string;
  icon: LucideIcon;
  end?: boolean;
}

const NAV: Record<string, NavItem> = {
  overview: { to: "/", text: "Overview", icon: LayoutDashboard, end: true },
  orders: { to: "/orders", text: "Resolusi", icon: LifeBuoy },
  moderation: { to: "/moderation", text: "Moderasi", icon: ShieldCheck },
  fraud: { to: "/fraud", text: "Fraud & Risk", icon: ShieldAlert },
  finance: { to: "/finance", text: "Finance", icon: Landmark },
  merch: { to: "/merchandising", text: "Merchandising", icon: Tags },
  logistics: { to: "/logistics", text: "Logistik", icon: Truck },
  governance: { to: "/governance", text: "Akses & Peran", icon: KeyRound },
  audit: { to: "/audit", text: "Audit Log", icon: ScrollText },
  monitor: { to: "/monitor", text: "Status Layanan", icon: Activity },
};

const ROLE_NAV: Record<StaffRole, Array<{ label?: string; items: NavItem[] }>> = {
  SUPER_ADMIN: [
    { items: [NAV.overview] },
    {
      label: "Operasi",
      items: [NAV.orders, NAV.moderation, NAV.fraud, NAV.finance, NAV.merch, NAV.logistics],
    },
    { label: "Admin", items: [NAV.governance, NAV.audit, NAV.monitor] },
  ],
  CS_AGENT: [{ items: [NAV.orders, NAV.monitor] }],
  TRUST_SAFETY: [{ items: [NAV.moderation, NAV.monitor] }],
  FRAUD_RISK: [{ items: [NAV.fraud, NAV.monitor] }],
  FINANCE_OPS: [{ items: [NAV.finance, NAV.monitor] }],
  CATEGORY_MERCH: [{ items: [NAV.merch, NAV.monitor] }],
  LOGISTICS_OPS: [{ items: [NAV.logistics, NAV.monitor] }],
};

const initialsOf = (name: string) =>
  name
    .replace(/\(.*?\)/g, "")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() ?? "")
    .join("");

export function ConsoleShell({
  staff,
  refreshing,
  lastSyncedAt,
  badges = {},
  onRefresh,
  onLogout,
  children,
}: ConsoleShellProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const groups = ROLE_NAV[staff.role];
  const flatItems = useMemo(() => groups.flatMap((g) => g.items), [groups]);
  const current = flatItems.find((i) => (i.end ? location.pathname === i.to : location.pathname.startsWith(i.to)));

  useEffect(() => {
    setMenuOpen(false);
    setUserMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
      if (e.key === "Escape") {
        setMenuOpen(false);
        setUserMenuOpen(false);
        setPaletteOpen(false);
      }
    };
    const onDoc = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) setUserMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDoc);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDoc);
    };
  }, []);

  const sidebar = (
    <div className="flex h-full flex-col border-r border-line bg-surface">
      <div className="flex h-12 items-center gap-2.5 border-b border-line px-4">
        <span className="flex h-6 w-6 items-center justify-center rounded-[5px] bg-ink text-[12px] font-bold text-white">
          N
        </span>
        <span className="text-[13px] font-semibold tracking-[-0.01em] text-ink">NusaMart</span>
        <span className="text-[13px] text-faint">Ops</span>
      </div>

      <nav aria-label="Navigasi" className="flex-1 overflow-y-auto px-2 py-3">
        {groups.map((group, gi) => (
          <div key={gi} className={gi > 0 ? "mt-4" : ""}>
            {group.label && (
              <div className="mb-1 px-2.5 text-[11px] font-medium text-faint">{group.label}</div>
            )}
            <ul className="space-y-px">
              {group.items.map((item) => {
                const Icon = item.icon;
                const badge = badges[item.to];
                return (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end={item.end}
                      className={({ isActive }) =>
                        `relative flex h-8 items-center gap-2.5 rounded-md px-2.5 text-[13px] transition-colors ${
                          isActive
                            ? "bg-subtle font-medium text-ink before:absolute before:left-0 before:top-1.5 before:bottom-1.5 before:w-[2px] before:rounded-full before:bg-accent"
                            : "text-muted hover:bg-hover hover:text-ink"
                        }`
                      }
                    >
                      <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                      <span className="flex-1 truncate">{item.text}</span>
                      {badge ? (
                        <span className="min-w-5 rounded px-1 text-center font-mono text-[11px] font-medium text-danger">
                          {badge}
                        </span>
                      ) : null}
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div ref={userMenuRef} className="relative border-t border-line p-2">
        {userMenuOpen && (
          <div className="absolute bottom-full left-2 right-2 mb-1 overflow-hidden rounded-lg border border-line bg-surface shadow-[0_8px_24px_rgba(12,12,16,0.12)]">
            <div className="border-b border-line px-3 py-2.5">
              <div className="truncate text-[12px] text-muted">{staff.email}</div>
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="flex h-9 w-full items-center gap-2 px-3 text-[13px] text-ink-2 hover:bg-subtle"
            >
              <LogOut className="h-4 w-4" strokeWidth={1.75} />
              Keluar
            </button>
          </div>
        )}
        <button
          type="button"
          onClick={() => setUserMenuOpen((v) => !v)}
          className="flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left hover:bg-subtle"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink text-[11px] font-semibold text-white">
            {initialsOf(staff.name) || "OP"}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13px] font-medium text-ink">{staff.name}</span>
            <span className="block truncate text-[11px] text-muted">
              {staff.name.toLowerCase() === STAFF_ROLE_LABEL[staff.role].toLowerCase()
                ? staff.email
                : STAFF_ROLE_LABEL[staff.role]}
            </span>
          </span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-canvas text-ink">
      <aside className="sticky top-0 hidden h-screen w-56 shrink-0 lg:block">{sidebar}</aside>

      {menuOpen && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-40 flex lg:hidden">
          <div className="h-full w-60 max-w-[80vw]">{sidebar}</div>
          <button
            type="button"
            aria-label="Tutup menu"
            onClick={() => setMenuOpen(false)}
            className="flex-1 bg-ink/30"
          />
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-12 items-center justify-between gap-3 border-b border-line bg-surface/95 px-4 backdrop-blur sm:px-6">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Buka menu"
              className="-ml-1 flex h-8 w-8 items-center justify-center rounded-md text-muted hover:bg-subtle lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <span className="hidden text-[13px] text-faint sm:inline">{STAFF_ROLE_LABEL[staff.role]}</span>
            <span className="hidden text-faint sm:inline">/</span>
            <span className="truncate text-[13px] font-medium text-ink">{current?.text ?? "Ops"}</span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="hidden h-8 w-56 items-center gap-2 rounded-md border border-line bg-canvas px-2.5 text-[13px] text-faint transition-colors hover:border-line-strong md:flex"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="flex-1 text-left">Cari halaman</span>
              <kbd className="rounded border border-line bg-surface px-1 font-mono text-[10px] text-muted">⌘K</kbd>
            </button>
            {lastSyncedAt && (
              <span className="hidden font-mono text-[11px] text-faint sm:inline">
                {lastSyncedAt.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}
              </span>
            )}
            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshing}
              aria-label="Sinkronkan data"
              title="Sinkronkan data"
              className="flex h-8 w-8 items-center justify-center rounded-md border border-line text-muted transition-colors hover:bg-subtle hover:text-ink disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 py-6 sm:px-6">{children}</main>
      </div>

      {paletteOpen && (
        <CommandPalette
          items={flatItems}
          onClose={() => setPaletteOpen(false)}
          onSelect={(to) => {
            setPaletteOpen(false);
            navigate(to);
          }}
        />
      )}
    </div>
  );
}

function CommandPalette({
  items,
  onClose,
  onSelect,
}: {
  items: NavItem[];
  onClose: () => void;
  onSelect: (to: string) => void;
}) {
  const [q, setQ] = useState("");
  const [idx, setIdx] = useState(0);
  const filtered = items.filter((i) => i.text.toLowerCase().includes(q.trim().toLowerCase()));

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-start justify-center bg-ink/25 px-4 pt-[14vh]" onMouseDown={onClose}>
      <div
        className="w-full max-w-md overflow-hidden rounded-lg border border-line bg-surface shadow-[0_24px_64px_rgba(12,12,16,0.22)]"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 border-b border-line px-3">
          <Search className="h-4 w-4 text-faint" />
          <input
            autoFocus
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setIdx(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setIdx((i) => Math.min(filtered.length - 1, i + 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setIdx((i) => Math.max(0, i - 1));
              } else if (e.key === "Enter" && filtered[idx]) {
                onSelect(filtered[idx].to);
              }
            }}
            placeholder="Ke halaman…"
            className="h-11 flex-1 bg-transparent text-[14px] text-ink placeholder:text-faint focus:outline-none"
          />
          <button type="button" onClick={onClose} aria-label="Tutup" className="text-faint hover:text-ink">
            <X className="h-4 w-4" />
          </button>
        </div>
        <ul className="max-h-72 overflow-y-auto p-1.5">
          {filtered.length === 0 && <li className="px-3 py-6 text-center text-[13px] text-muted">Tidak ditemukan</li>}
          {filtered.map((item, i) => {
            const Icon = item.icon;
            return (
              <li key={item.to}>
                <button
                  type="button"
                  onMouseEnter={() => setIdx(i)}
                  onClick={() => onSelect(item.to)}
                  className={`flex h-9 w-full items-center gap-2.5 rounded-md px-2.5 text-[13px] ${
                    i === idx ? "bg-subtle text-ink" : "text-ink-2"
                  }`}
                >
                  <Icon className="h-4 w-4 text-muted" strokeWidth={1.75} />
                  {item.text}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
