import type { AuditEntry } from "../../domain/types";
import { formatTimestamp } from "../../utils/format";
import { Panel, StatusTag } from "../../components/ui/primitives";

interface AuditLogPageProps {
  logs: AuditEntry[];
  loading: boolean;
}

export function AuditLogPage({ logs, loading }: AuditLogPageProps) {
  return (
    <section className="space-y-4">
      <div>
        <h1 className="text-lg font-bold tracking-tight text-slate-950">Audit Log Internal</h1>
        <p className="text-xs text-slate-600">
          Setiap permintaan mutasi yang melewati internal-admin-gateway direkam secara append-only di internal-iam-service.
        </p>
      </div>

      <Panel className="overflow-hidden">
        {loading ? (
          <div role="status" className="p-6 text-center text-xs text-slate-600">
            Memuat log audit...
          </div>
        ) : logs.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-600">
            Belum ada entri audit tercatat. Lakukan blokir atau pemulihan produk di halaman Trust & Safety.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] text-slate-600">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Audit ID</th>
                  <th className="px-4 py-2.5 font-semibold">Actor</th>
                  <th className="px-4 py-2.5 font-semibold">Peran</th>
                  <th className="px-4 py-2.5 font-semibold">Method & Path</th>
                  <th className="px-4 py-2.5 font-semibold">HTTP</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.map((entry) => (
                  <tr key={entry.id}>
                    <td className="px-4 py-2.5 font-mono text-slate-600">{entry.id}</td>
                    <td className="px-4 py-2.5 font-mono font-medium text-slate-950">{entry.actor_id}</td>
                    <td className="px-4 py-2.5">
                      <StatusTag tone="slate">{entry.actor_role}</StatusTag>
                    </td>
                    <td className="px-4 py-2.5 font-mono text-slate-800">
                      <span className="font-semibold">{entry.method}</span> {entry.path}
                    </td>
                    <td className="px-4 py-2.5">
                      <StatusTag tone={entry.status < 400 ? "blue" : "red"}>{entry.status}</StatusTag>
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-slate-600">
                      {formatTimestamp(entry.created_at)}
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
