import React from "react";

interface AuthShellProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

export function AuthShell({ title, subtitle, children }: AuthShellProps) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr] bg-stone-50">
      <aside className="hidden lg:flex flex-col justify-between border-r border-emerald-900/10 bg-emerald-950 p-12 text-stone-100">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-600 text-sm font-bold text-white">
            NM
          </span>
          <span className="text-lg font-bold tracking-tight text-white">NusaMart</span>
        </div>

        <div className="max-w-md space-y-5">
          <p className="text-xs font-semibold uppercase tracking-widest text-emerald-300">
            Marketplace Customer & Mitra
          </p>
          <h2 className="text-3xl font-bold leading-snug tracking-tight text-white">
            Satu akun untuk belanja kebutuhan harian atau membuka toko online Anda.
          </h2>
          <p className="text-sm leading-relaxed text-emerald-100/80">
            Mulai sebagai Customer untuk berbelanja dengan rekening bersama, lalu aktifkan toko kapan saja
            untuk naik status menjadi Mitra NusaMart.
          </p>
        </div>

        <p className="text-xs text-emerald-200/70">NusaMart Marketplace</p>
      </aside>

      <main className="flex flex-col items-center justify-center px-5 py-10 sm:px-8">
        <div className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-6 sm:p-8 shadow-xs">
          <div className="mb-6 flex items-center gap-2.5 lg:hidden">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-700 text-xs font-bold text-white">
              NM
            </span>
            <span className="text-base font-bold tracking-tight text-stone-900">NusaMart</span>
          </div>

          <header className="mb-6 space-y-1.5">
            <h1 className="text-2xl font-bold tracking-tight text-stone-950">{title}</h1>
            <p className="text-sm text-stone-600">{subtitle}</p>
          </header>

          {children}
        </div>
      </main>
    </div>
  );
}
