import { useState } from "react";
import type { Staff, StaffRole } from "../../domain/types";
import { Button, Input, Panel, StatusTag } from "../../components/ui/primitives";

interface GovernancePageProps {
  currentStaffId: string;
  staffList: Staff[];
  loading: boolean;
  onCreateStaff: (payload: { name: string; email: string; password: string; role: StaffRole }) => Promise<void>;
  onToggleActive: (staffId: string, active: boolean) => Promise<void>;
}

const ALL_ROLES: StaffRole[] = [
  "SUPER_ADMIN",
  "CS_AGENT",
  "TRUST_SAFETY",
  "FRAUD_RISK",
  "FINANCE_OPS",
  "CATEGORY_MERCH",
  "LOGISTICS_OPS",
];

const RBAC_MATRIX: Array<{ capability: string } & Record<StaffRole, boolean>> = [
  {
    capability: "Kelola Staf, RBAC & Audit Log",
    SUPER_ADMIN: true,
    CS_AGENT: false,
    TRUST_SAFETY: false,
    FRAUD_RISK: false,
    FINANCE_OPS: false,
    CATEGORY_MERCH: false,
    LOGISTICS_OPS: false,
  },
  {
    capability: "Intervensi Sengketa & Status Pesanan",
    SUPER_ADMIN: true,
    CS_AGENT: true,
    TRUST_SAFETY: false,
    FRAUD_RISK: false,
    FINANCE_OPS: false,
    CATEGORY_MERCH: false,
    LOGISTICS_OPS: false,
  },
  {
    capability: "Moderasi Produk & Toko (Blokir/Pulihkan)",
    SUPER_ADMIN: true,
    CS_AGENT: false,
    TRUST_SAFETY: true,
    FRAUD_RISK: true,
    FINANCE_OPS: false,
    CATEGORY_MERCH: false,
    LOGISTICS_OPS: false,
  },
  {
    capability: "Bekukan / Pulihkan Akun User (Fraud & Risk)",
    SUPER_ADMIN: true,
    CS_AGENT: false,
    TRUST_SAFETY: false,
    FRAUD_RISK: true,
    FINANCE_OPS: false,
    CATEGORY_MERCH: false,
    LOGISTICS_OPS: false,
  },
  {
    capability: "Monitor Pembayaran, Escrow & Settlement",
    SUPER_ADMIN: true,
    CS_AGENT: true,
    TRUST_SAFETY: false,
    FRAUD_RISK: true,
    FINANCE_OPS: true,
    CATEGORY_MERCH: false,
    LOGISTICS_OPS: false,
  },
  {
    capability: "Kurasi Kategori, Campaign & Merchandising",
    SUPER_ADMIN: true,
    CS_AGENT: false,
    TRUST_SAFETY: false,
    FRAUD_RISK: false,
    FINANCE_OPS: false,
    CATEGORY_MERCH: true,
    LOGISTICS_OPS: false,
  },
  {
    capability: "Monitor SLA Kurir, Pengiriman & Tarif Wilayah",
    SUPER_ADMIN: true,
    CS_AGENT: true,
    TRUST_SAFETY: false,
    FRAUD_RISK: false,
    FINANCE_OPS: false,
    CATEGORY_MERCH: false,
    LOGISTICS_OPS: true,
  },
  {
    capability: "Health & Latency Monitor",
    SUPER_ADMIN: true,
    CS_AGENT: true,
    TRUST_SAFETY: true,
    FRAUD_RISK: true,
    FINANCE_OPS: true,
    CATEGORY_MERCH: true,
    LOGISTICS_OPS: true,
  },
];

export function GovernancePage({
  currentStaffId,
  staffList,
  loading,
  onCreateStaff,
  onToggleActive,
}: GovernancePageProps) {
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<StaffRole>("TRUST_SAFETY");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onCreateStaff({ name, email, password, role });
      setName("");
      setEmail("");
      setPassword("");
      setShowAdd(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold tracking-tight text-slate-950">Dashboard Governance & RBAC</h1>
          <p className="text-xs text-slate-600">
            Pengelolaan identitas 7 peran karyawan internal, aktivasi akses, dan matriks kebijakan RBAC (internal-iam-service).
          </p>
        </div>
        <Button compact onClick={() => setShowAdd((v) => !v)}>
          {showAdd ? "Tutup Form" : "Tambah Staf Internal"}
        </Button>
      </div>

      {showAdd && (
        <Panel className="p-4">
          <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="gov-name" className="mb-1 block text-xs font-semibold text-slate-700">
                Nama Staf
              </label>
              <Input id="gov-name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Contoh: Rina Risk" />
            </div>
            <div>
              <label htmlFor="gov-email" className="mb-1 block text-xs font-semibold text-slate-700">
                Email Internal
              </label>
              <Input id="gov-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="rina@ops.nusamart.id" />
            </div>
            <div>
              <label htmlFor="gov-pass" className="mb-1 block text-xs font-semibold text-slate-700">
                Password Awal (min 8 karakter)
              </label>
              <Input id="gov-pass" type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="NusaOps#2026" />
            </div>
            <div>
              <label htmlFor="gov-role" className="mb-1 block text-xs font-semibold text-slate-700">
                Peran RBAC
              </label>
              <select
                id="gov-role"
                value={role}
                onChange={(e) => setRole(e.target.value as StaffRole)}
                className="flex min-h-11 sm:min-h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900"
              >
                <option value="CS_AGENT">CS_AGENT (Customer Support / Resolution)</option>
                <option value="TRUST_SAFETY">TRUST_SAFETY (Content Moderator)</option>
                <option value="FRAUD_RISK">FRAUD_RISK (Fraud & Risk Analyst)</option>
                <option value="FINANCE_OPS">FINANCE_OPS (Finance & Settlement)</option>
                <option value="CATEGORY_MERCH">CATEGORY_MERCH (Campaign & Merchandising)</option>
                <option value="LOGISTICS_OPS">LOGISTICS_OPS (Logistics & Courier Ops)</option>
                <option value="SUPER_ADMIN">SUPER_ADMIN (System Admin)</option>
              </select>
            </div>
            <div className="sm:col-span-2 lg:col-span-4 flex justify-end gap-2">
              <Button variant="outline" compact onClick={() => setShowAdd(false)}>
                Batal
              </Button>
              <Button type="submit" compact disabled={saving}>
                {saving ? "Menyimpan..." : "Buat Akun Staf"}
              </Button>
            </div>
          </form>
        </Panel>
      )}

      <Panel className="overflow-hidden">
        <div className="border-b border-slate-200 px-4 py-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
            Akun Karyawan Internal ({staffList.length})
          </h2>
        </div>
        {loading ? (
          <div role="status" className="p-6 text-center text-xs text-slate-600">
            Memuat data staf...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] text-slate-600">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Staff ID</th>
                  <th className="px-4 py-2.5 font-semibold">Nama</th>
                  <th className="px-4 py-2.5 font-semibold">Email</th>
                  <th className="px-4 py-2.5 font-semibold">Peran</th>
                  <th className="px-4 py-2.5 font-semibold">Dashboard</th>
                  <th className="px-4 py-2.5 font-semibold">Status</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Kontrol Akses</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {staffList.map((s) => (
                  <tr key={s.id}>
                    <td className="px-4 py-2.5 font-mono text-slate-700">{s.id}</td>
                    <td className="px-4 py-2.5 font-medium text-slate-950">{s.name}</td>
                    <td className="px-4 py-2.5 font-mono text-slate-600">{s.email}</td>
                    <td className="px-4 py-2.5">
                      <StatusTag tone="blue">{s.role}</StatusTag>
                    </td>
                    <td className="px-4 py-2.5 font-mono text-[11px] text-slate-600">
                      {(s.allowed_dashboards ?? []).join(", ") || "-"}
                    </td>
                    <td className="px-4 py-2.5">
                      <StatusTag tone={s.active ? "slate" : "red"}>{s.active ? "ACTIVE" : "REVOKED"}</StatusTag>
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <Button
                        variant={s.active ? "danger" : "outline"}
                        compact
                        disabled={s.id === currentStaffId}
                        onClick={() => void onToggleActive(s.id, !s.active)}
                      >
                        {s.id === currentStaffId ? "Sesi Aktif" : s.active ? "Cabut Akses" : "Aktifkan"}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Panel className="overflow-hidden">
        <div className="border-b border-slate-200 px-4 py-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">Matriks Hak Akses (7 Internal RBAC Roles)</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] text-slate-600">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Kapabilitas Endpoint</th>
                {ALL_ROLES.map((r) => (
                  <th key={r} className="px-3 py-2.5 text-center font-mono font-semibold whitespace-nowrap">
                    {r}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {RBAC_MATRIX.map((row) => (
                <tr key={row.capability}>
                  <td className="px-4 py-2.5 font-medium text-slate-900">{row.capability}</td>
                  {ALL_ROLES.map((r) => (
                    <td key={r} className="px-3 py-2.5 text-center font-mono">
                      <StatusTag tone={row[r] ? "blue" : "slate"}>{row[r] ? "ALLOW" : "DENY"}</StatusTag>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </section>
  );
}
