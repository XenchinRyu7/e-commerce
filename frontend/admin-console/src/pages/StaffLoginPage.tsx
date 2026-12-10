import { useState } from "react";
import { useNavigate } from "react-router-dom";
import type { Staff } from "../domain/types";
import { internalApi } from "../services/internalApi";
import { Button, Input, Panel, StatusTag } from "../components/ui/primitives";

interface StaffLoginPageProps {
  onSuccess: (staff: Staff, token: string) => void;
}

export function StaffLoginPage({ onSuccess }: StaffLoginPageProps) {
  const navigate = useNavigate();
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
      navigate("/");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-between bg-slate-100 px-4 py-10">
      <div className="mx-auto flex w-full max-w-md items-center justify-between text-xs text-slate-600">
        <span className="font-mono font-semibold text-slate-800">NUSAMART // OPS</span>
        <StatusTag tone="slate">INTERNAL ZONE</StatusTag>
      </div>

      <main className="mx-auto my-8 w-full max-w-md">
        <Panel className="p-6 sm:p-8 shadow-xs">
          <header className="mb-6 border-b border-slate-200 pb-4">
            <h1 className="text-xl font-bold tracking-tight text-slate-950">Internal Operations Console</h1>
            <p className="mt-1 text-xs text-slate-600">
              Masuk menggunakan kredensial karyawan internal (internal-iam-service). Akun Customer dan Mitra tidak
              memiliki akses ke zona ini.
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
              {loading ? "Memverifikasi kredensial..." : "Masuk ke Console"}
            </Button>
          </form>
        </Panel>
      </main>

      <footer className="mx-auto w-full max-w-md text-center text-[11px] text-slate-600">
        Seluruh tindakan perubahan data dicatat otomatis pada audit log dengan identitas X-Admin-ID.
      </footer>
    </div>
  );
}
