import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import type { User } from "../domain/types";
import { api } from "../services/api";
import { AuthShell } from "../components/layout/AuthShell";
import { Button, Input } from "../components/ui/primitives";

interface LoginPageProps {
  onSuccess: (user: User, token: string) => void;
}

export function LoginPage({ onSuccess }: LoginPageProps) {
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
      const res = await api.login(email, password);
      onSuccess(res.user, res.access_token);
      if (res.user.role === "ADMIN") navigate("/admin");
      else if (res.user.role === "MITRA") navigate("/mitra");
      else navigate("/");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Masuk ke NusaMart" subtitle="Gunakan email dan password akun Anda untuk melanjutkan.">
      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{error}</div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-zinc-700">Email</label>
          <Input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nama@nusamart.id"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-zinc-700">Password</label>
          <Input
            type="password"
            required
            minLength={6}
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Masukkan password"
          />
        </div>

        <Button type="submit" disabled={loading} className="w-full bg-emerald-600 text-white hover:bg-emerald-700">
          {loading ? "Memproses..." : "Masuk"}
        </Button>
      </form>

      <p className="text-center text-xs text-zinc-500">
        Belum punya akun NusaMart?{" "}
        <Link to="/register" className="font-semibold text-emerald-600 hover:text-emerald-700">
          Daftar sekarang
        </Link>
      </p>
    </AuthShell>
  );
}
