import type { Staff } from "../../domain/types";
import { Panel, StatusTag } from "../../components/ui/primitives";

interface StaffDirectoryPageProps {
  staffList: Staff[];
  loading: boolean;
}

export function StaffDirectoryPage({ staffList, loading }: StaffDirectoryPageProps) {
  return (
    <section className="space-y-4">
      <div>
        <h1 className="text-lg font-bold tracking-tight text-slate-950">Direktori Karyawan Internal</h1>
        <p className="text-xs text-slate-600">Dikelola oleh internal-iam-service (terpisah dari database Customer).</p>
      </div>

      <Panel className="overflow-hidden">
        {loading ? (
          <div role="status" className="p-6 text-center text-xs text-slate-600">
            Memuat daftar karyawan...
          </div>
        ) : staffList.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-600">Data karyawan tidak tersedia.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] text-slate-600">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Staff ID</th>
                  <th className="px-4 py-2.5 font-semibold">Nama</th>
                  <th className="px-4 py-2.5 font-semibold">Email Internal</th>
                  <th className="px-4 py-2.5 font-semibold">Peran RBAC</th>
                  <th className="px-4 py-2.5 font-semibold">Status</th>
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
                    <td className="px-4 py-2.5">
                      <StatusTag tone={s.active ? "slate" : "red"}>{s.active ? "ACTIVE" : "DISABLED"}</StatusTag>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </section>
  );
}
