import { useState } from "react";
import { Store } from "lucide-react";
import type { User } from "../domain/types";
import { api } from "../services/api";
import { Button, Card, Input } from "../components/ui/primitives";

interface AuthPageProps {
  onSuccess: (user: User, token: string) => void;
}

export function AuthPage({ onSuccess }: AuthPageProps) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("buyer@demo.local");
  const [password, setPassword] = useState("password123");
  const [role, setRole] = useState<"BUYER" | "SELLER">("BUYER");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res =
        mode === "login"
          ? await api.login(email, password)
          : await api.register({ name, email, password, role });
      onSuccess(res.user, res.access_token);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (demoEmail: string) => {
    setMode("login");
    setEmail(demoEmail);
    setPassword("password123");
    setError("");
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-zinc-50 px-4 py-12">
      <div className="mb-6 flex items-center gap-2.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-600 text-white">
          <Store className="h-5 w-5" />
        </div>
        <span className="text-xl font-bold tracking-tight text-zinc-900">tokopedia-clone</span>
      </div>

      <Card className="w-full max-w-md p-6 sm:p-8 shadow-xs">
        <div className="mb-6 flex items-center justify-between border-b border-zinc-100 pb-4">
          <div>
            <h1 className="text-lg font-semibold text-zinc-950">
              {mode === "login" ? "Masuk ke akun" : "Daftar akun baru"}
            </h1>
            <p className="text-xs text-zinc-500">
              {mode === "login" ? "Belanja, kelola toko, atau akses back-office." : "Mulai belanja atau buka toko gratis."}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setMode(mode === "login" ? "register" : "login");
              setError("");
            }}
            className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 cursor-pointer"
          >
            {mode === "login" ? "Daftar" : "Masuk"}
          </button>
        </div>

        {error && (
          <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "register" && (
            <>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-700">Nama Lengkap</label>
                <Input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Contoh: Budi Santoso" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-700">Daftar Sebagai</label>
                <div className="grid grid-cols-2 gap-2">
                  {(["BUYER", "SELLER"] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setRole(r)}
                      className={`rounded-md border py-2 text-xs font-medium cursor-pointer ${
                        role === r
                          ? "border-emerald-600 bg-emerald-50 text-emerald-700"
                          : "border-zinc-200 text-zinc-600 hover:bg-zinc-50"
                      }`}
                    >
                      {r === "BUYER" ? "Pembeli (Buyer)" : "Penjual (Seller)"}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-700">Email</label>
            <Input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-700">Password</label>
            <Input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimal 6 karakter"
            />
          </div>

          <Button
            type="submit"
            disabled={loading}
            className="w-full bg-emerald-600 text-white hover:bg-emerald-700"
          >
            {loading ? "Memproses..." : mode === "login" ? "Masuk" : "Daftar Sekarang"}
          </Button>
        </form>

        <div className="mt-6 border-t border-zinc-100 pt-4">
          <div className="mb-2 text-[11px] font-medium text-zinc-400">Akun demo cepat (password: password123)</div>
          <div className="grid grid-cols-3 gap-2">
            <Button size="sm" variant="outline" onClick={() => fillDemo("buyer@demo.local")}>
              Buyer
            </Button>
            <Button size="sm" variant="outline" onClick={() => fillDemo("seller@demo.local")}>
              Seller
            </Button>
            <Button size="sm" variant="outline" onClick={() => fillDemo("admin@demo.local")}>
              Admin
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
