import React, { useEffect, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { Menu, RefreshCw, X } from "lucide-react";
import type { Staff, StaffRole } from "../../domain/types";
import { Button, StatusTag } from "../ui/primitives";

interface ConsoleShellProps {
  staff: Staff;
  refreshing: boolean;
  onRefresh: () => void;
  onLogout: () => void;
  children: React.ReactNode;
}

interface RoleTheme {
  brand: string;
  host: string;
  sidebarBg: string;
  activeNav: string;
  badgeText: string;
}

export const ROLE_HOME_ROUTE: Record<StaffRole, string> = {
  SUPER_ADMIN: "/governance",
  CS_AGENT: "/orders",
  TRUST_SAFETY: "/moderation",
  FRAUD_RISK: "/fraud",
  FINANCE_OPS: "/finance",
  CATEGORY_MERCH: "/merchandising",
  LOGISTICS_OPS: "/logistics",
};

const ROLE_THEMES: Record<StaffRole, RoleTheme> = {
  SUPER_ADMIN: {
    brand: "NUSAMART // IAM",
    host: "iam.ops.nusamart.id",
    sidebarBg: "bg-slate-900",
    activeNav: "bg-blue-700 text-white",
    badgeText: "SYSTEM ADMIN",
  },
  CS_AGENT: {
    brand: "PUSAT RESOLUSI",
    host: "resolution.ops.nusamart.id",
    sidebarBg: "bg-sky-950",
    activeNav: "bg-sky-600 text-white",
    badgeText: "CS RESOLUTION",
  },
  TRUST_SAFETY: {
    brand: "TRUST & SAFETY",
    host: "trust.ops.nusamart.id",
    sidebarBg: "bg-amber-950",
    activeNav: "bg-amber-600 text-white",
    badgeText: "MODERATION",
  },
  FRAUD_RISK: {
    brand: "FRAUD & RISK",
    host: "risk.ops.nusamart.id",
    sidebarBg: "bg-rose-950",
    activeNav: "bg-rose-600 text-white",
    badgeText: "RISK RADAR",
  },
  FINANCE_OPS: {
    brand: "FINANCE // OPS",
    host: "finance.ops.nusamart.id",
    sidebarBg: "bg-emerald-950",
    activeNav: "bg-emerald-600 text-white",
    badgeText: "SETTLEMENT",
  },
  CATEGORY_MERCH: {
    brand: "MERCH STUDIO",
    host: "merch.ops.nusamart.id",
    sidebarBg: "bg-purple-950",
    activeNav: "bg-purple-600 text-white",
    badgeText: "CAMPAIGN",
  },
  LOGISTICS_OPS: {
    brand: "LOGISTICS CMD",
    host: "logistics.ops.nusamart.id",
    sidebarBg: "bg-teal-950",
    activeNav: "bg-teal-600 text-white",
    badgeText: "COURIER OPS",
  },
};

const routeTitles: Record<string, string> = {
  "/": "Overview Operasional",
  "/monitor": "System Health & Latency Monitor",
  "/moderation": "Trust & Safety Moderation Desk",
  "/orders": "Pusat Resolusi — Sengketa & Pesanan",
  "/fraud": "Fraud & Risk Radar",
  "/finance": "Finance & Settlement Ops",
  "/merchandising": "Category, Campaign & Merchandising Studio",
  "/logistics": "Logistics & Courier Ops",
  "/governance": "Governance & RBAC Control Plane",
  "/audit": "Immutable Audit Log",
};

export function ConsoleShell({ staff, refreshing, onRefresh, onLogout, children }: ConsoleShellProps) {
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  const theme = ROLE_THEMES[staff.role];
  const role = staff.role;

  const navGroups: Array<{ label: string; items: Array<{ to: string; text: string; end: boolean }> }> = [];

  if (role === "SUPER_ADMIN") {
    navGroups.push(
      {
        label: "IAM & Governance",
        items: [
          { to: "/governance", text: "Governance & RBAC", end: false },
          { to: "/audit", text: "Audit Log", end: false },
          { to: "/monitor", text: "System Monitor", end: false },
          { to: "/", text: "Executive Overview", end: true },
        ],
      },
      {
        label: "Akses Lintas Console",
        items: [
          { to: "/orders", text: "Pusat Resolusi (CS)", end: false },
          { to: "/moderation", text: "Trust & Safety", end: false },
          { to: "/fraud", text: "Fraud & Risk Radar", end: false },
          { to: "/finance", text: "Finance & Settlement", end: false },
          { to: "/merchandising", text: "Merchandising Studio", end: false },
          { to: "/logistics", text: "Logistics & Courier", end: false },
        ],
      }
    );
  } else if (role === "CS_AGENT") {
    navGroups.push({
      label: "Pusat Resolusi",
      items: [
        { to: "/orders", text: "Sengketa & Pesanan", end: false },
        { to: "/monitor", text: "Status Layanan", end: false },
      ],
    });
  } else if (role === "TRUST_SAFETY") {
    navGroups.push({
      label: "Content Moderation",
      items: [
        { to: "/moderation", text: "Moderasi Produk", end: false },
        { to: "/monitor", text: "Status Layanan", end: false },
      ],
    });
  } else if (role === "FRAUD_RISK") {
    navGroups.push({
      label: "Risk & Compliance",
      items: [
        { to: "/fraud", text: "Fraud & Risk Radar", end: false },
        { to: "/monitor", text: "Status Layanan", end: false },
      ],
    });
  } else if (role === "FINANCE_OPS") {
    navGroups.push({
      label: "Treasury & Settlement",
      items: [
        { to: "/finance", text: "Escrow & Settlement", end: false },
        { to: "/monitor", text: "Status Layanan", end: false },
      ],
    });
  } else if (role === "CATEGORY_MERCH") {
    navGroups.push({
      label: "Merchandising",
      items: [
        { to: "/merchandising", text: "Kurasi & Flash Sale", end: false },
        { to: "/monitor", text: "Status Layanan", end: false },
      ],
    });
  } else if (role === "LOGISTICS_OPS") {
    navGroups.push({
      label: "Courier Operations",
      items: [
        { to: "/logistics", text: "SLA Kurir & Resi", end: false },
        { to: "/monitor", text: "Status Layanan", end: false },
      ],
    });
  }

  const sidebarContent = (
    <div className={`flex h-full flex-col justify-between ${theme.sidebarBg} text-slate-200`}>
      <div>
        <div className="flex h-13 items-center justify-between border-b border-white/10 px-4">
          <div className="font-mono text-xs font-bold tracking-wide text-white">{theme.brand}</div>
          <span className="rounded bg-white/15 px-1.5 py-0.5 font-mono text-[10px] text-white">{theme.badgeText}</span>
        </div>

        <nav aria-label="Navigasi internal console" className="p-3 space-y-5">
          {navGroups.map((group) => (
            <div key={group.label}>
              <div className="mb-1.5 px-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                {group.label}
              </div>
              <ul className="space-y-0.5">
                {group.items.map((item) => (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end={item.end}
                      className={({ isActive }) =>
                        `flex min-h-11 sm:min-h-9 items-center rounded-md px-2.5 text-xs font-medium transition-colors ${
                          isActive ? theme.activeNav : "text-slate-300 hover:bg-white/10 hover:text-white"
                        }`
                      }
                    >
                      {item.text}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      <div className="border-t border-white/10 p-3 space-y-2">
        <div className="rounded bg-white/10 px-2.5 py-2">
          <div className="truncate text-xs font-semibold text-white">{staff.name}</div>
          <div className="mt-0.5 flex items-center justify-between gap-2 font-mono text-[10px] text-slate-300">
            <span>{staff.id}</span>
            <span>{staff.role}</span>
          </div>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="flex min-h-11 sm:min-h-8 w-full items-center justify-center rounded-md border border-white/20 text-xs font-medium text-slate-100 hover:bg-white/10 cursor-pointer"
        >
          Keluar / Ganti Role
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 border-r border-slate-200">{sidebarContent}</aside>

      {menuOpen && (
        <div role="dialog" aria-modal="true" aria-label="Menu navigasi" className="fixed inset-0 z-40 flex lg:hidden">
          <div className="w-64 max-w-[80vw] h-full shadow-xl">{sidebarContent}</div>
          <div className="flex-1 bg-slate-950/40 p-3 flex justify-end items-start">
            <Button variant="outline" compact onClick={() => setMenuOpen(false)} aria-label="Tutup menu">
              <X aria-hidden="true" className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-13 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <Button
              variant="ghost"
              compact
              className="lg:hidden"
              onClick={() => setMenuOpen(true)}
              aria-label="Buka menu navigasi"
            >
              <Menu aria-hidden="true" className="h-4 w-4" />
            </Button>
            <span className="truncate text-sm font-semibold text-slate-900">
              {routeTitles[location.pathname] ?? theme.brand}
            </span>
            <span className="hidden sm:inline-flex">
              <StatusTag tone="slate">{theme.host}</StatusTag>
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button variant="outline" compact onClick={onRefresh} disabled={refreshing} className="whitespace-nowrap">
              <RefreshCw aria-hidden="true" className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
              <span>Muat ulang</span>
            </Button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
