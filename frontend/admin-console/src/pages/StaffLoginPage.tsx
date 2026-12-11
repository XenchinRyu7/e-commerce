import { useState } from "react";
import type { Staff } from "../domain/types";
import { internalApi } from "../services/internalApi";
import { Button, Input, Panel, StatusTag } from "../components/ui/primitives";

interface StaffLoginPageProps {
  onSuccess: (staff: Staff, token: string) => void;
}

const DEMO_ROLES = [
  { role: "SUPER_ADMIN", email: "superadmin@ops.nusamart.id", label: "Super Admin" },
  { role: "CS_AGENT", email: "cs@ops.nusamart.id", label: "CS Resolution" },
  { role: "TRUST_SAFETY", email: "trust@ops.nusamart.id", label: "Trust & Safety" },
  { role: "FRAUD_RISK", email: "fraud@ops.nusamart.id", label: "Fraud & Risk" },
  { role: "FINANCE_OPS", email: "finance@ops.nusamart.id", label: "Finance Ops" },
  { role: "CATEGORY_MERCH", email: "merch@ops.nusamart.id", label: "Merchandising" },
  { role: "LOGISTICS_OPS", email: "logistics@ops.nusamart.id", label: "Logistics Ops" },
];

export function StaffLoginPage({ onSuccess }: StaffLoginPageProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await internalApi.login(email, password);
      onSuccess(res.staff, res.access_token);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-between bg-slate-100 px-4 py-10">
      <div className="mx-auto flex w-full max-w-lg items-center justify-between text-xs text-slate-600">
        <span className="font-mono font-semibold text-slate-800">NUSAMART // INTERNAL SSO</span>
        <StatusTag tone="slate">7 ROLE CONSOLES</StatusTag>
      </div>

      <main className="mx-auto my-8 w-full max-w-lg">
        <Panel className="p-6 sm:p-8 shadow-xs">
          <header className="mb-6 border-b border-slate-200 pb-4">
            <h1 className="text-xl font-bold tracking-tight text-slate-950">Internal Operations SSO</h1>
            <p className="mt-1 text-xs text-slate-600">
              Masuk dengan kredensial karyawan internal (internal-iam-service). Sistem otomatis mengarahkan ke console khusus divisi Anda.
            </p>
          </header>

          {error && (
            <div role="alert" className="mb-4 rounded-md border border-red-300 bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="staff-email" className="mb-1 block text-xs font-semibold text-slate-700">
                Email Karyawan
              </label>
              <Input
                id="staff-email"
                type="email"
                required
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="superadmin@ops.nusamart.id"
              />
            </div>

            <div>
              <label htmlFor="staff-password" className="mb-1 block text-xs font-semibold text-slate-700">
                Password
              </label>
              <Input
                id="staff-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan password internal"
              />
            </div>

            <Button type="submit" disabled={loading} className="w-full">
              {loading ? "Memverifikasi kredensial..." : "Masuk ke Console Divisi"}
            </Button>
          </form>

          <div className="mt-6 border-t border-slate-200 pt-4">
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Quick-Fill Akun Demo (7 Role Internal)
            </div>
            <div className="flex flex-wrap gap-1.5">
              {DEMO_ROLES.map((d) => (
                <button
                  key={d.role}
                  type="button"
                  onClick={() => {
                    setEmail(d.email);
                    setPassword("NusaOps#2026");
                  }}
                  className="rounded-md border border-slate-300 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-200 cursor-pointer"
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>
        </Panel>
      </main>

      <footer className="mx-auto w-full max-w-lg text-center text-[11px] text-slate-600">
        Seluruh tindakan perubahan data dicatat otomatis pada audit log dengan identitas X-Admin-ID.
      </footer>
    </div>
  );
}
