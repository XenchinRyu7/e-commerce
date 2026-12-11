import { useState } from "react";
import type { Staff } from "../domain/types";
import { internalApi } from "../services/internalApi";
import { Button, Input, Panel } from "../components/ui/primitives";

interface StaffLoginPageProps {
  onSuccess: (staff: Staff, token: string) => void;
}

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
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8F9FB] px-4 py-10">
      <div className="mb-6 text-center">
        <span className="font-mono text-sm font-bold tracking-tight text-[#101828]">NUSAMART OPS</span>
      </div>

      <main className="w-full max-w-sm">
        <Panel className="p-6 sm:p-8">
          <header className="mb-6">
            <h1 className="text-lg font-bold tracking-tight text-[#101828]">Masuk Internal</h1>
          </header>

          {error && (
            <div role="alert" className="mb-4 rounded-md border border-red-300 bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="staff-email" className="mb-1 block text-xs font-semibold text-slate-700">
                Email
              </label>
              <Input
                id="staff-email"
                type="email"
                required
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@ops.nusamart.id"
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
                placeholder="Password"
              />
            </div>

            <Button type="submit" disabled={loading} className="w-full">
              {loading ? "Memverifikasi..." : "Masuk"}
            </Button>
          </form>
        </Panel>
      </main>
    </div>
  );
}
