import type { AuditEntry, StaffRole } from "../../domain/types";
import { formatTimestamp } from "../../utils/format";
import { STAFF_ROLE_LABEL } from "../../utils/labels";
import { StatusTag } from "../../components/ui/primitives";
import { EmptyState, LoadingRows, PageHeader, Section, TableWrap } from "../../components/ui/ops";

interface AuditLogPageProps {
  logs: AuditEntry[];
  loading: boolean;
}

const METHOD_COLOR: Record<string, string> = {
  GET: "text-muted",
  POST: "text-ok",
  PUT: "text-info",
  PATCH: "text-warn",
  DELETE: "text-danger",
};

export function AuditLogPage({ logs, loading }: AuditLogPageProps) {
  return (
    <div className="space-y-5">
      <PageHeader title="Audit log" />

      <Section title="Riwayat aktivitas" count={logs.length}>
        {loading && logs.length === 0 ? (
          <LoadingRows rows={6} />
        ) : logs.length === 0 ? (
          <EmptyState message="Belum ada catatan audit" />
        ) : (
          <TableWrap>
            <table className="ops-table">
              <thead>
                <tr>
                  <th>Waktu</th>
                  <th>Actor</th>
                  <th>Peran</th>
                  <th>Request</th>
                  <th className="num">HTTP</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((entry) => {
                  const roleLabel = STAFF_ROLE_LABEL[entry.actor_role as StaffRole] ?? entry.actor_role;
                  return (
                    <tr key={entry.id}>
                      <td className="font-mono text-[12px] text-muted">{formatTimestamp(entry.created_at)}</td>
                      <td className="font-mono text-[12px] font-medium text-ink">{entry.actor_id}</td>
                      <td className="text-ink-2">{roleLabel}</td>
                      <td className="font-mono text-[12px]">
                        <span className={`mr-2 font-semibold ${METHOD_COLOR[entry.method] ?? "text-ink-2"}`}>
                          {entry.method}
                        </span>
                        <span className="text-ink-2">{entry.path}</span>
                      </td>
                      <td className="text-right">
                        <StatusTag tone={entry.status < 400 ? "ok" : "danger"}>{entry.status}</StatusTag>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </TableWrap>
        )}
      </Section>
    </div>
  );
}
