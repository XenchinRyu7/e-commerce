import React from "react";
import { Store } from "lucide-react";

interface AuthShellProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

export function AuthShell({ title, subtitle, children }: AuthShellProps) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2 bg-white">
      {/* Left Brand Panel */}
      <div className="hidden lg:flex flex-col justify-between bg-zinc-950 p-12 text-zinc-50">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-600 text-white">
            <Store className="h-5 w-5" />
          </div>
          <span className="text-lg font-bold tracking-tight">NusaMart</span>
        </div>

        <div className="max-w-md space-y-3">
          <h2 className="text-3xl font-semibold tracking-tight leading-tight">
            Belanja harian dan kelola bisnis dalam satu ekosistem.
          </h2>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Platform marketplace modern dengan transaksi aman berbasis rekening bersama, pengiriman terintegrasi, dan
            kontrol penuh untuk Customer, Mitra, dan Admin.
          </p>
        </div>

        <p className="text-xs text-zinc-500">© 2026 NusaMart. All rights reserved.</p>
      </div>

      {/* Right Form Panel */}
      <div className="flex flex-col items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm space-y-6">
          <div className="flex items-center gap-2 lg:hidden">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white">
              <Store className="h-4 w-4" />
            </div>
            <span className="text-base font-bold tracking-tight text-zinc-900">NusaMart</span>
          </div>

          <div className="space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight text-zinc-950">{title}</h1>
            <p className="text-sm text-zinc-500">{subtitle}</p>
          </div>

          {children}
        </div>
      </div>
    </div>
  );
}
