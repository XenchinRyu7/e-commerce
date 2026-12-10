import { useState } from "react";
import { Activity, FileText, LayoutDashboard, Package, ShieldAlert, Wallet } from "lucide-react";
import type { Order, Payment, Product, User } from "../../domain/types";
import { formatIDR } from "../../utils/format";
import { Badge, Button, Card } from "../../components/ui/primitives";

type AdminSection = "overview" | "moderation" | "orders" | "audit";

export interface AuditEntry {
  id: string;
  adminId: string;
  action: string;
  target: string;
  timestamp: string;
}

interface AdminDashboardProps {
  user: User;
  products: Product[];
  orders: Order[];
  payments: Payment[];
  auditLogs: AuditEntry[];
  onModerate: (productId: string, status: "ACTIVE" | "BLOCKED") => void;
}

export function AdminDashboard({
  user,
  products,
  orders,
  payments,
  auditLogs,
  onModerate,
}: AdminDashboardProps) {
  const [section, setSection] = useState<AdminSection>("overview");

  const escrowTotal = payments
    .filter((p) => p.escrow_status === "HELD_IN_ESCROW")
    .reduce((sum, p) => sum + p.amount_idr, 0);

  const navItems = [
    { id: "overview" as const, label: "Overview", icon: LayoutDashboard },
    { id: "moderation" as const, label: "Trust & Safety", icon: ShieldAlert },
    { id: "orders" as const, label: "Monitor Pesanan", icon: Package },
    { id: "audit" as const, label: `Audit Log (${auditLogs.length})`, icon: FileText },
  ];

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[220px_1fr]">
      {/* Back-Office Sidebar */}
      <aside className="space-y-1">
        <div className="mb-3 rounded-lg border border-zinc-200 bg-white p-3">
          <div className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">Internal Console</div>
          <div className="mt-0.5 text-sm font-semibold text-zinc-900">{user.name}</div>
          <div className="mt-1 flex items-center gap-1.5">
            <Badge variant={user.role === "ADMIN" ? "success" : "destructive"}>{user.role}</Badge>
            <span className="font-mono text-[10px] text-zinc-400">{user.id}</span>
          </div>
        </div>

        {navItems.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setSection(id)}
            className={`flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
              section === id
                ? "bg-zinc-900 text-white"
                : "text-zinc-600 hover:bg-zinc-200/60 hover:text-zinc-900"
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </aside>

      {/* Main Dashboard Area */}
      <div className="space-y-6">
        {section === "overview" && (
          <>
            <div>
              <h1 className="text-xl font-semibold tracking-tight">Back-Office Overview</h1>
              <p className="text-xs text-zinc-500">
                Terhubung ke <code className="rounded bg-zinc-100 px-1 py-0.5">internal-admin-gateway (:8090)</code>{" "}
                dengan verifikasi RBAC & header <code className="rounded bg-zinc-100 px-1 py-0.5">X-Admin-ID</code>.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <Card className="p-4">
                <div className="flex items-center justify-between text-xs text-zinc-500">
                  <span>Produk Aktif</span>
                  <Package className="h-4 w-4 text-zinc-400" />
                </div>
                <div className="mt-2 text-2xl font-semibold tabular-nums">{products.length}</div>
                <div className="mt-1 text-[11px] text-zinc-400">catalog-service</div>
              </Card>
              <Card className="p-4">
                <div className="flex items-center justify-between text-xs text-zinc-500">
                  <span>Total Pesanan</span>
                  <Activity className="h-4 w-4 text-zinc-400" />
                </div>
                <div className="mt-2 text-2xl font-semibold tabular-nums">{orders.length}</div>
                <div className="mt-1 text-[11px] text-zinc-400">order-service</div>
              </Card>
              <Card className="p-4">
                <div className="flex items-center justify-between text-xs text-zinc-500">
                  <span>Dana Escrow</span>
                  <Wallet className="h-4 w-4 text-emerald-600" />
                </div>
                <div className="mt-2 text-xl font-semibold tabular-nums">{formatIDR(escrowTotal)}</div>
                <div className="mt-1 text-[11px] text-zinc-400">payment-service</div>
              </Card>
              <Card className="p-4">
                <div className="flex items-center justify-between text-xs text-zinc-500">
                  <span>Aksi Audit</span>
                  <ShieldAlert className="h-4 w-4 text-zinc-400" />
                </div>
                <div className="mt-2 text-2xl font-semibold tabular-nums">{auditLogs.length}</div>
                <div className="mt-1 text-[11px] text-zinc-400">X-Admin-ID tracked</div>
              </Card>
            </div>
          </>
        )}

        {(section === "overview" || section === "moderation") && (
          <Card className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-3.5">
              <div>
                <h2 className="text-sm font-semibold">Trust & Safety — Moderasi Produk</h2>
                <p className="text-[11px] text-zinc-500">Blokir listing yang melanggar kebijakan NusaMart.</p>
              </div>
              <Badge variant="outline">PATCH /internal/v1/products/:id/moderate</Badge>
            </div>
            <div className="divide-y divide-zinc-100">
              {products.map((p) => (
                <div key={p.id} className="flex items-center justify-between px-5 py-3.5">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-zinc-400">{p.id}</span>
                      <span className="text-sm font-medium text-zinc-900">{p.name}</span>
                      <Badge variant={p.status === "ACTIVE" ? "success" : "destructive"}>{p.status}</Badge>
                    </div>
                    <div className="text-xs text-zinc-500 tabular-nums">
                      Mitra: {p.merchant_id} · {formatIDR(p.price_idr)} · Stok: {p.stock}
                    </div>
                  </div>
                  <Button size="sm" variant="destructive" onClick={() => onModerate(p.id, "BLOCKED")}>
                    Blokir
                  </Button>
                </div>
              ))}
            </div>
          </Card>
        )}

        {section === "orders" && (
          <Card className="overflow-hidden">
            <div className="border-b border-zinc-200 px-5 py-3.5">
              <h2 className="text-sm font-semibold">Monitoring Pesanan & Escrow</h2>
            </div>
            {orders.length === 0 ? (
              <div className="p-8 text-center text-xs text-zinc-400">Belum ada transaksi tercatat.</div>
            ) : (
              <div className="divide-y divide-zinc-100">
                {orders.map((o) => (
                  <div key={o.id} className="flex items-center justify-between px-5 py-3 text-xs">
                    <div>
                      <span className="font-mono font-semibold text-zinc-900">{o.id}</span>
                      <span className="ml-2 text-zinc-600">
                        {o.product_name} × {o.quantity}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-medium tabular-nums">{formatIDR(o.total_price_idr)}</span>
                      <Badge variant="outline">{o.status}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        )}

        {section === "audit" && (
          <Card className="overflow-hidden">
            <div className="border-b border-zinc-200 px-5 py-3.5">
              <h2 className="text-sm font-semibold">Audit Log Internal</h2>
            </div>
            {auditLogs.length === 0 ? (
              <div className="p-8 text-center text-xs text-zinc-400">
                Belum ada aksi moderasi pada sesi ini. Coba blokir satu produk di tab Trust & Safety.
              </div>
            ) : (
              <div className="divide-y divide-zinc-100">
                {auditLogs.map((log) => (
                  <div key={log.id} className="flex items-center justify-between px-5 py-3 text-xs">
                    <div className="space-x-2">
                      <Badge variant="outline">{log.adminId}</Badge>
                      <span className="font-medium text-zinc-900">{log.action}</span>
                      <span className="font-mono text-zinc-500">{log.target}</span>
                    </div>
                    <span className="text-zinc-400">{log.timestamp}</span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        )}
      </div>
    </div>
  );
}
