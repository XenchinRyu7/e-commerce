import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import type { User } from "../domain/types";
import { api } from "../services/api";
import { AuthShell } from "../components/layout/AuthShell";
import { Button, Input } from "../components/ui/primitives";

interface RegisterPageProps {
  onSuccess: (user: User, token: string) => void;
}

export function RegisterPage({ onSuccess }: RegisterPageProps) {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"CUSTOMER" | "MITRA">("CUSTOMER");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await api.register({ name, email, password, role });
      onSuccess(res.user, res.access_token);
      navigate(res.user.role === "MITRA" ? "/mitra" : "/");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Buat akun NusaMart" subtitle="Pilih jenis akun dan lengkapi data diri Anda.">
      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{error}</div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-zinc-700">Jenis Akun</label>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { value: "CUSTOMER", label: "Customer" },
                { value: "MITRA", label: "Mitra Toko" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setRole(opt.value)}
                className={`rounded-md border py-2 text-xs font-medium transition-colors cursor-pointer ${
                  role === opt.value
                    ? "border-emerald-600 bg-emerald-50 text-emerald-700"
                    : "border-zinc-200 text-zinc-600 hover:bg-zinc-50"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-zinc-700">Nama Lengkap</label>
          <Input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Contoh: Budi Santoso" />
        </div>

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
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimal 6 karakter"
          />
        </div>

        <Button type="submit" disabled={loading} className="w-full bg-emerald-600 text-white hover:bg-emerald-700">
          {loading ? "Mendaftar..." : "Daftar"}
        </Button>
      </form>

      <p className="text-center text-xs text-zinc-500">
        Sudah punya akun?{" "}
        <Link to="/login" className="font-semibold text-emerald-600 hover:text-emerald-700">
          Masuk di sini
        </Link>
      </p>
    </AuthShell>
  );
}
