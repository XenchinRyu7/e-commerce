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
      navigate(res.user.role === "SELLER" ? "/seller" : "/");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Masuk ke NusaMart" subtitle="Gunakan email dan password akun Buyer atau Seller Anda.">
      {error && (
        <div role="alert" className="mb-4 rounded-lg border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="login-email" className="mb-1.5 block text-xs font-semibold text-stone-700">
            Email
          </label>
          <Input
            id="login-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nama@nusamart.id"
          />
        </div>

        <div>
          <label htmlFor="login-password" className="mb-1.5 block text-xs font-semibold text-stone-700">
            Password
          </label>
          <Input
            id="login-password"
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Masukkan password"
          />
        </div>

        <Button type="submit" disabled={loading} className="w-full">
          {loading ? "Memverifikasi..." : "Masuk"}
        </Button>
      </form>

      <p className="mt-6 text-center text-xs text-stone-600">
        Belum punya akun NusaMart?{" "}
        <Link to="/register" className="font-semibold text-emerald-700 underline-offset-4 hover:underline">
          Daftar akun baru
        </Link>
      </p>
    </AuthShell>
  );
}
