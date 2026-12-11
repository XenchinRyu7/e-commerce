import React from "react";

interface AuthShellProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

export function AuthShell({ title, subtitle, children }: AuthShellProps) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F4F5F7] px-4 py-10">
      <div className="mb-6 text-center">
        <span className="text-2xl font-extrabold tracking-tight text-[#00AA5B]">nusamart</span>
      </div>

      <main className="w-full max-w-sm rounded-2xl border border-[#E5E7EB] bg-white p-6 sm:p-8 shadow-[0_2px_12px_rgba(16,24,40,0.05)]">
        <header className="mb-6">
          <h1 className="text-xl font-bold tracking-tight text-[#111827]">{title}</h1>
          {subtitle && <p className="mt-1 text-xs text-[#6B7280]">{subtitle}</p>}
        </header>

        {children}
      </main>
    </div>
  );
}
