import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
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
      setError("Password belum memenuhi seluruh aturan keamanan.");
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
      subtitle="Akun baru dimulai sebagai Customer. Anda dapat membuka toko dan naik status ke Mitra setelah masuk."
    >
      {error && (
        <div role="alert" className="mb-4 rounded-lg border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="reg-name" className="mb-1.5 block text-xs font-semibold text-stone-700">
            Nama Lengkap
          </label>
          <Input
            id="reg-name"
            required
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Contoh: Budi Santoso"
          />
        </div>

        <div>
          <label htmlFor="reg-email" className="mb-1.5 block text-xs font-semibold text-stone-700">
            Email
          </label>
          <Input
            id="reg-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nama@nusamart.id"
          />
        </div>

        <div>
          <label htmlFor="reg-password" className="mb-1.5 block text-xs font-semibold text-stone-700">
            Password
          </label>
          <Input
            id="reg-password"
            type="password"
            required
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Buat password yang kuat"
            aria-describedby="password-rules"
          />

          <ul id="password-rules" className="mt-2.5 space-y-1.5 rounded-lg border border-stone-200 bg-stone-50 p-3">
            {pwCheck.rules.map((rule) => (
              <li
                key={rule.id}
                className={`flex items-center gap-2 text-xs ${
                  rule.valid ? "font-semibold text-emerald-800" : "text-stone-600"
                }`}
              >
                <span aria-hidden="true" className="inline-block w-3.5 text-center font-bold">
                  {rule.valid ? "✓" : "•"}
                </span>
                <span>{rule.label}</span>
              </li>
            ))}
          </ul>
        </div>

        <Button type="submit" disabled={loading || !pwCheck.isValid} className="w-full">
          {loading ? "Mendaftarkan akun..." : "Buat Akun Customer"}
        </Button>
      </form>

      <p className="mt-6 text-center text-xs text-stone-600">
        Sudah punya akun?{" "}
        <Link to="/login" className="font-semibold text-emerald-700 underline-offset-4 hover:underline">
          Masuk ke akun
        </Link>
      </p>
    </AuthShell>
  );
}
