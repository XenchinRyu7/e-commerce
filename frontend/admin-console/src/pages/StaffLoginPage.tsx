import { useState } from "react";
import type { Staff } from "../domain/types";
import { internalApi } from "../services/internalApi";
import { Button, Field, Input, Panel } from "../components/ui/primitives";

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
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 py-12">
      <div className="w-full max-w-[360px] space-y-6">
        <div className="flex items-center justify-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-ink text-[13px] font-semibold text-white">
            N
          </span>
          <span className="text-[14px] font-semibold tracking-[-0.01em] text-ink">NusaMart Ops</span>
        </div>

        <Panel className="p-6">
          <h1 className="mb-5 text-[16px] font-semibold tracking-[-0.015em] text-ink">Masuk</h1>

          {error && (
            <div
              role="alert"
              className="mb-4 rounded-md border border-[#f3c9c6] bg-[#fdf5f4] px-3 py-2 text-[12px] text-danger"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <Field label="Email" htmlFor="staff-email">
              <Input
                id="staff-email"
                type="email"
                required
                autoFocus
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@ops.nusamart.id"
              />
            </Field>

            <Field label="Password" htmlFor="staff-password">
              <Input
                id="staff-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </Field>

            <Button type="submit" disabled={loading} className="mt-1 w-full">
              {loading ? "Memverifikasi..." : "Masuk"}
            </Button>
          </form>
        </Panel>
      </div>
    </div>
  );
}
