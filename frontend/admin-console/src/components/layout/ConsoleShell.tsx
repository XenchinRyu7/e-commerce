import React, { useEffect, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { Menu, RefreshCw, X } from "lucide-react";
import type { Staff } from "../../domain/types";
import { Button, StatusTag } from "../ui/primitives";

interface ConsoleShellProps {
  staff: Staff;
  refreshing: boolean;
  onRefresh: () => void;
  onLogout: () => void;
  children: React.ReactNode;
}

const routeTitles: Record<string, string> = {
  "/": "Dashboard Admin Overview",
  "/monitor": "Dashboard Monitor Layanan",
  "/moderation": "Trust & Safety Moderation",
  "/orders": "Orders & Escrow Monitor",
  "/governance": "Dashboard Governance & RBAC",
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

  const isSuperAdmin = staff.role === "SUPER_ADMIN";

  const navGroups = [
    {
      label: "Operations",
      items: [
        { to: "/", text: "Admin Overview", end: true },
        { to: "/monitor", text: "System Monitor", end: false },
        { to: "/moderation", text: "Trust & Safety", end: false },
        { to: "/orders", text: "Orders & Escrow", end: false },
      ],
    },
    ...(isSuperAdmin
      ? [
          {
            label: "Governance",
            items: [
              { to: "/governance", text: "Governance & RBAC", end: false },
              { to: "/audit", text: "Audit Log", end: false },
            ],
          },
        ]
      : []),
  ];

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-slate-900 text-slate-200">
      <div>
        <div className="flex h-13 items-center justify-between border-b border-slate-800 px-4">
          <div className="font-mono text-xs font-semibold tracking-wide text-white">NUSAMART // OPS</div>
          <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">VPN</span>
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
                          isActive
                            ? "bg-blue-700 text-white"
                            : "text-slate-300 hover:bg-slate-800 hover:text-white"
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

      <div className="border-t border-slate-800 p-3 space-y-2">
        <div className="rounded bg-slate-800/70 px-2.5 py-2">
          <div className="truncate text-xs font-semibold text-white">{staff.name}</div>
          <div className="mt-0.5 flex items-center justify-between gap-2 font-mono text-[10px] text-slate-300">
            <span>{staff.id}</span>
            <span>{staff.role}</span>
          </div>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="flex min-h-11 sm:min-h-8 w-full items-center justify-center rounded-md border border-slate-700 text-xs font-medium text-slate-200 hover:bg-slate-800"
        >
          Keluar Sesi
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Desktop fixed left sidebar */}
      <aside className="hidden lg:block lg:w-60 lg:shrink-0 border-r border-slate-200">{sidebarContent}</aside>

      {/* Mobile sidebar drawer */}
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

      {/* Right operational workspace */}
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
              {routeTitles[location.pathname] ?? "Internal Operations"}
            </span>
            <span className="hidden sm:inline-flex">
              <StatusTag tone="slate">internal-admin-gateway:8090</StatusTag>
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
