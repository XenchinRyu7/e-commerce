import { useState } from "react";
import { Check, Minus, Plus } from "lucide-react";
import type { Staff, StaffRole } from "../../domain/types";
import { STAFF_ROLE_LABEL } from "../../utils/labels";
import { Button, Field, Input, Select } from "../../components/ui/primitives";
import {
  ConfirmDialog,
  EmptyState,
  LoadingRows,
  PageHeader,
  Section,
  StateBadge,
  TableWrap,
} from "../../components/ui/ops";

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
    capability: "Kelola staf & audit log",
    SUPER_ADMIN: true,
    CS_AGENT: false,
    TRUST_SAFETY: false,
    FRAUD_RISK: false,
    FINANCE_OPS: false,
    CATEGORY_MERCH: false,
    LOGISTICS_OPS: false,
  },
  {
    capability: "Resolusi & ubah status pesanan",
    SUPER_ADMIN: true,
    CS_AGENT: true,
    TRUST_SAFETY: false,
    FRAUD_RISK: false,
    FINANCE_OPS: false,
    CATEGORY_MERCH: false,
    LOGISTICS_OPS: false,
  },
  {
    capability: "Moderasi produk & toko",
    SUPER_ADMIN: true,
    CS_AGENT: false,
    TRUST_SAFETY: true,
    FRAUD_RISK: true,
    FINANCE_OPS: false,
    CATEGORY_MERCH: false,
    LOGISTICS_OPS: false,
  },
  {
    capability: "Bekukan & pulihkan akun",
    SUPER_ADMIN: true,
    CS_AGENT: false,
    TRUST_SAFETY: false,
    FRAUD_RISK: true,
    FINANCE_OPS: false,
    CATEGORY_MERCH: false,
    LOGISTICS_OPS: false,
  },
  {
    capability: "Ledger pembayaran & escrow",
    SUPER_ADMIN: true,
    CS_AGENT: true,
    TRUST_SAFETY: false,
    FRAUD_RISK: true,
    FINANCE_OPS: true,
    CATEGORY_MERCH: false,
    LOGISTICS_OPS: false,
  },
  {
    capability: "Kurasi kategori & promo",
    SUPER_ADMIN: true,
    CS_AGENT: false,
    TRUST_SAFETY: false,
    FRAUD_RISK: false,
    FINANCE_OPS: false,
    CATEGORY_MERCH: true,
    LOGISTICS_OPS: false,
  },
  {
    capability: "SLA kurir & pengiriman",
    SUPER_ADMIN: true,
    CS_AGENT: true,
    TRUST_SAFETY: false,
    FRAUD_RISK: false,
    FINANCE_OPS: false,
    CATEGORY_MERCH: false,
    LOGISTICS_OPS: true,
  },
  {
    capability: "Status layanan",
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
  const [pendingToggle, setPendingToggle] = useState<Staff | null>(null);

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
    <div className="space-y-5">
      <PageHeader
        title="Akses & peran"
        actions={
          <Button variant={showAdd ? "outline" : "primary"} compact onClick={() => setShowAdd((v) => !v)}>
            {!showAdd && <Plus className="h-3.5 w-3.5" />}
            {showAdd ? "Tutup" : "Tambah staf"}
          </Button>
        }
      />

      {showAdd && (
        <Section title="Staf baru" flush={false}>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Nama" htmlFor="gov-name">
              <Input id="gov-name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Rina Pratama" />
            </Field>
            <Field label="Email" htmlFor="gov-email">
              <Input
                id="gov-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="rina@ops.nusamart.id"
              />
            </Field>
            <Field label="Password awal" htmlFor="gov-pass">
              <Input
                id="gov-pass"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min. 8 karakter"
              />
            </Field>
            <Field label="Peran" htmlFor="gov-role">
              <Select
                id="gov-role"
                value={role}
                onChange={(e) => setRole(e.target.value as StaffRole)}
                className="w-full"
              >
                {ALL_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {STAFF_ROLE_LABEL[r]}
                  </option>
                ))}
              </Select>
            </Field>
            <div className="flex justify-end gap-2 sm:col-span-2 lg:col-span-4">
              <Button variant="outline" compact onClick={() => setShowAdd(false)}>
                Batal
              </Button>
              <Button type="submit" compact disabled={saving}>
                {saving ? "Menyimpan..." : "Simpan"}
              </Button>
            </div>
          </form>
        </Section>
      )}

      <Section title="Staf internal" count={staffList.length}>
        {loading && staffList.length === 0 ? (
          <LoadingRows rows={6} />
        ) : staffList.length === 0 ? (
          <EmptyState message="Belum ada staf" />
        ) : (
          <TableWrap>
            <table className="ops-table">
              <thead>
                <tr>
                  <th>Nama</th>
                  <th>Email</th>
                  <th>Peran</th>
                  <th>Status</th>
                  <th className="num">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {staffList.map((s) => {
                  const isSelf = s.id === currentStaffId;
                  return (
                    <tr key={s.id}>
                      <td className="strong">
                        {s.name}
                        {isSelf && <span className="ml-2 text-[11px] font-normal text-faint">Anda</span>}
                      </td>
                      <td className="id">{s.email}</td>
                      <td className="text-ink-2">{STAFF_ROLE_LABEL[s.role]}</td>
                      <td>
                        <StateBadge domain="account" value={s.active ? "ACTIVE" : "REVOKED"} />
                      </td>
                      <td className="text-right">
                        <Button
                          variant={s.active ? "danger" : "outline"}
                          compact
                          disabled={isSelf}
                          onClick={() => setPendingToggle(s)}
                        >
                          {s.active ? "Cabut akses" : "Aktifkan"}
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </TableWrap>
        )}
      </Section>

      <Section title="Matriks akses" count={ALL_ROLES.length}>
        <TableWrap>
          <table className="ops-table">
            <thead>
              <tr>
                <th>Kapabilitas</th>
                {ALL_ROLES.map((r) => (
                  <th key={r} className="!text-center">
                    {STAFF_ROLE_LABEL[r]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {RBAC_MATRIX.map((row) => (
                <tr key={row.capability}>
                  <td className="strong">{row.capability}</td>
                  {ALL_ROLES.map((r) => (
                    <td key={r} className="text-center">
                      {row[r] ? (
                        <Check className="mx-auto h-3.5 w-3.5 text-ok" aria-label="Diizinkan" />
                      ) : (
                        <Minus className="mx-auto h-3.5 w-3.5 text-line-strong" aria-label="Tidak diizinkan" />
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      </Section>

      <ConfirmDialog
        open={Boolean(pendingToggle)}
        title={pendingToggle?.active ? `Cabut akses ${pendingToggle.name}?` : `Aktifkan ${pendingToggle?.name ?? ""}?`}
        message={
          pendingToggle?.active
            ? `Sesi ${pendingToggle.email} tidak lagi bisa mengakses konsol internal.`
            : `${pendingToggle?.email ?? ""} dapat kembali masuk dengan peran ${pendingToggle ? STAFF_ROLE_LABEL[pendingToggle.role] : ""}.`
        }
        confirmLabel={pendingToggle?.active ? "Cabut akses" : "Aktifkan"}
        destructive={Boolean(pendingToggle?.active)}
        onCancel={() => setPendingToggle(null)}
        onConfirm={() => {
          const target = pendingToggle;
          setPendingToggle(null);
          if (target) void onToggleActive(target.id, !target.active);
        }}
      />
    </div>
  );
}
