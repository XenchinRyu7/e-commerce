import React, { useEffect, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { Menu, RefreshCw, X } from "lucide-react";
import type { Staff, StaffRole } from "../../domain/types";
import { Button } from "../ui/primitives";

interface ConsoleShellProps {
  staff: Staff;
  refreshing: boolean;
  onRefresh: () => void;
  onLogout: () => void;
  children: React.ReactNode;
}

interface RoleMeta {
  brand: string;
  host: string;
  dotColor: string;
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

// Restrained enterprise indicator colors on a unified neutral rail (Stripe/Linear ops aesthetic).
const ROLE_META: Record<StaffRole, RoleMeta> = {
  SUPER_ADMIN: {
    brand: "IAM & Governance",
    host: "iam.ops.nusamart.id",
    dotColor: "#111827",
    badgeText: "SUPER_ADMIN",
  },
  CS_AGENT: {
    brand: "Pusat Resolusi",
    host: "resolution.ops.nusamart.id",
    dotColor: "#0284C7",
    badgeText: "CS_AGENT",
  },
  TRUST_SAFETY: {
    brand: "Trust & Safety",
    host: "trust.ops.nusamart.id",
    dotColor: "#D97706",
    badgeText: "TRUST_SAFETY",
  },
  FRAUD_RISK: {
    brand: "Fraud & Risk",
    host: "risk.ops.nusamart.id",
    dotColor: "#DC2626",
    badgeText: "FRAUD_RISK",
  },
  FINANCE_OPS: {
    brand: "Finance & Settlement",
    host: "finance.ops.nusamart.id",
    dotColor: "#059669",
    badgeText: "FINANCE_OPS",
  },
  CATEGORY_MERCH: {
    brand: "Merchandising",
    host: "merch.ops.nusamart.id",
    dotColor: "#4F46E5",
    badgeText: "CATEGORY_MERCH",
  },
  LOGISTICS_OPS: {
    brand: "Logistics Ops",
    host: "logistics.ops.nusamart.id",
    dotColor: "#0D9488",
    badgeText: "LOGISTICS_OPS",
  },
};

const routeTitles: Record<string, string> = {
  "/": "Executive Overview",
  "/monitor": "System Health & Latency",
  "/moderation": "Content Moderation",
  "/orders": "Dispute Resolution & Orders",
  "/fraud": "Fraud & Risk Radar",
  "/finance": "Finance & Settlement Ledger",
  "/merchandising": "Category & Campaign Studio",
  "/logistics": "Logistics & Courier SLA",
  "/governance": "Staff & RBAC Governance",
  "/audit": "Append-Only Audit Trail",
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

  const meta = ROLE_META[staff.role];
  const role = staff.role;

  const navGroups: Array<{ label: string; items: Array<{ to: string; text: string; end: boolean }> }> = [];

  if (role === "SUPER_ADMIN") {
    navGroups.push(
      {
        label: "Control Plane",
        items: [
          { to: "/governance", text: "Governance & RBAC", end: false },
          { to: "/audit", text: "Audit Trail", end: false },
          { to: "/monitor", text: "System Health", end: false },
          { to: "/", text: "Overview", end: true },
        ],
      },
      {
        label: "Division Consoles",
        items: [
          { to: "/orders", text: "Pusat Resolusi (CS)", end: false },
          { to: "/moderation", text: "Trust & Safety", end: false },
          { to: "/fraud", text: "Fraud & Risk", end: false },
          { to: "/finance", text: "Finance & Settlement", end: false },
          { to: "/merchandising", text: "Merchandising", end: false },
          { to: "/logistics", text: "Logistics & Courier", end: false },
        ],
      }
    );
  } else if (role === "CS_AGENT") {
    navGroups.push({
      label: "Pusat Resolusi",
      items: [
        { to: "/orders", text: "Sengketa & Pesanan", end: false },
        { to: "/monitor", text: "System Health", end: false },
      ],
    });
  } else if (role === "TRUST_SAFETY") {
    navGroups.push({
      label: "Moderation Queue",
      items: [
        { to: "/moderation", text: "Moderasi Produk", end: false },
        { to: "/monitor", text: "System Health", end: false },
      ],
    });
  } else if (role === "FRAUD_RISK") {
    navGroups.push({
      label: "Risk Operations",
      items: [
        { to: "/fraud", text: "Fraud & Risk Radar", end: false },
        { to: "/monitor", text: "System Health", end: false },
      ],
    });
  } else if (role === "FINANCE_OPS") {
    navGroups.push({
      label: "Treasury & Settlement",
      items: [
        { to: "/finance", text: "Escrow & Settlement", end: false },
        { to: "/monitor", text: "System Health", end: false },
      ],
    });
  } else if (role === "CATEGORY_MERCH") {
    navGroups.push({
      label: "Merchandising",
      items: [
        { to: "/merchandising", text: "Kurasi & Campaign", end: false },
        { to: "/monitor", text: "System Health", end: false },
      ],
    });
  } else if (role === "LOGISTICS_OPS") {
    navGroups.push({
      label: "Courier Ops",
      items: [
        { to: "/logistics", text: "SLA Kurir & Resi", end: false },
        { to: "/monitor", text: "System Health", end: false },
      ],
    });
  }

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[#F8F9FB] border-r border-[#E4E7EC] text-[#344054]">
      <div className="overflow-y-auto">
        <div className="flex h-13 items-center justify-between border-b border-[#E4E7EC] px-4">
          <div className="flex items-center gap-2 min-w-0">
            <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: meta.dotColor }} />
            <span className="truncate text-xs font-bold tracking-tight text-[#101828]">{meta.brand}</span>
          </div>
          <span className="rounded bg-[#EEF2F6] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#475467]">
            OPS
          </span>
        </div>

        <nav aria-label="Navigasi internal console" className="p-3 space-y-5">
          {navGroups.map((group) => (
            <div key={group.label}>
              <div className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-[#667085]">
                {group.label}
              </div>
              <ul className="space-y-0.5">
                {group.items.map((item) => (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end={item.end}
                      className={({ isActive }) =>
                        `flex h-8.5 items-center rounded-md px-2.5 text-xs transition-colors ${
                          isActive
                            ? "bg-white text-[#101828] font-semibold shadow-[0_1px_2px_rgba(16,24,40,0.06)] ring-1 ring-[#E4E7EC]"
                            : "text-[#475467] font-medium hover:bg-[#EEF2F6]/70 hover:text-[#101828]"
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

      <div className="border-t border-[#E4E7EC] p-3 space-y-2 bg-white">
        <div className="px-1">
          <div className="truncate text-xs font-semibold text-[#101828]">{staff.name}</div>
          <div className="mt-0.5 flex items-center justify-between gap-2 font-mono text-[10px] text-[#667085]">
            <span>{staff.id}</span>
            <span className="font-semibold text-[#344054]">{meta.badgeText}</span>
          </div>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="flex h-8 w-full items-center justify-center rounded-md border border-[#D0D5DD] bg-white text-xs font-medium text-[#344054] hover:bg-[#F9FAFB]"
        >
          Keluar Sesi
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F8F9FB] text-[#101828]">
      <aside className="hidden lg:block lg:w-60 lg:shrink-0 sticky top-0 h-screen">{sidebarContent}</aside>

      {menuOpen && (
        <div role="dialog" aria-modal="true" aria-label="Menu navigasi" className="fixed inset-0 z-40 flex lg:hidden">
          <div className="w-64 max-w-[80vw] h-full shadow-xl">{sidebarContent}</div>
          <div className="flex-1 bg-[#101828]/30 p-3 flex justify-end items-start">
            <Button variant="outline" compact onClick={() => setMenuOpen(false)} aria-label="Tutup menu">
              <X aria-hidden="true" className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-13 items-center justify-between gap-3 border-b border-[#E4E7EC] bg-white px-4 sm:px-6">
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
            <span className="truncate text-sm font-semibold text-[#101828]">
              {routeTitles[location.pathname] ?? meta.brand}
            </span>
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded bg-[#F2F4F7] px-2 py-0.5 font-mono text-[11px] text-[#475467]">
              <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: meta.dotColor }} />
              {meta.host}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button variant="outline" compact onClick={onRefresh} disabled={refreshing} className="whitespace-nowrap">
              <RefreshCw aria-hidden="true" className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
              <span>Sync</span>
            </Button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-6xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
