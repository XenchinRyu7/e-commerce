import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Check, Circle } from "lucide-react";
import type { User } from "../domain/types";
import { api } from "../services/api";
import { evaluatePassword } from "../utils/password";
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
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const pwCheck = useMemo(() => evaluatePassword(password), [password]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pwCheck.isValid) {
      setError("Password belum memenuhi seluruh kriteria keamanan.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const res = await api.register({ name, email, password });
      onSuccess(res.user, res.access_token);
      navigate("/");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Daftar akun NusaMart"
      subtitle="Mulai sebagai Customer — Anda bisa buka toko & upgrade ke Mitra kapan saja."
    >
      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{error}</div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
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
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Contoh: NusaMart@2026!"
          />

          <ul className="mt-2.5 space-y-1 rounded-md border border-zinc-200 bg-zinc-50 p-3">
            {pwCheck.rules.map((rule) => (
              <li
                key={rule.id}
                className={`flex items-center gap-2 text-[11px] ${
                  rule.valid ? "text-emerald-700 font-medium" : "text-zinc-500"
                }`}
              >
                {rule.valid ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Circle className="h-3 w-3 text-zinc-300" />}
                <span>{rule.label}</span>
              </li>
            ))}
          </ul>
        </div>

        <Button
          type="submit"
          disabled={loading || !pwCheck.isValid}
          className="w-full bg-emerald-600 text-white hover:bg-emerald-700"
        >
          {loading ? "Mendaftar..." : "Daftar Sekarang"}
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
