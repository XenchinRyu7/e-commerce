import { useCallback, useEffect, useState } from "react";
import { Navigate, Route, Routes, useNavigate } from "react-router-dom";
import type { AuditEntry, Order, Payment, Product, ServiceHealth, Staff } from "./domain/types";
import { internalApi } from "./services/internalApi";
import { StaffLoginPage } from "./pages/StaffLoginPage";
import { ConsoleShell } from "./components/layout/ConsoleShell";
import { OverviewPage } from "./features/overview/OverviewPage";
import { MonitorPage } from "./features/monitor/MonitorPage";
import { ModerationPage } from "./features/moderation/ModerationPage";
import { OrdersOpsPage } from "./features/orders/OrdersOpsPage";
import { GovernancePage } from "./features/governance/GovernancePage";
import { AuditLogPage } from "./features/audit/AuditLogPage";

const STAFF_SESSION_KEY = "nusamart_internal_session_v1";

export function App() {
  const navigate = useNavigate();
  const [staff, setStaff] = useState<Staff | null>(null);
  const [token, setToken] = useState("");

  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [staffList, setStaffList] = useState<Staff[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditEntry[]>([]);
  const [health, setHealth] = useState<ServiceHealth[]>([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState<{ tone: "ok" | "err"; text: string } | null>(null);

  const showNotice = (tone: "ok" | "err", text: string) => {
    setNotice({ tone, text });
    window.setTimeout(() => setNotice(null), 4000);
  };

  const loadData = useCallback(async (jwt: string, role: Staff["role"]) => {
    setLoading(true);
    setError("");
    try {
      const canReadProducts =
        role === "SUPER_ADMIN" || role === "TRUST_SAFETY" || role === "CATEGORY_MERCH" || role === "CS_AGENT";
      const canReadOrders =
        role === "SUPER_ADMIN" ||
        role === "CS_AGENT" ||
        role === "FRAUD_RISK" ||
        role === "FINANCE_OPS" ||
        role === "LOGISTICS_OPS";
      const canReadPayments =
        role === "SUPER_ADMIN" || role === "FINANCE_OPS" || role === "CS_AGENT" || role === "FRAUD_RISK";

      const [prods, ords, pays, sysHealth] = await Promise.all([
        canReadProducts ? internalApi.listProducts(jwt) : Promise.resolve([]),
        canReadOrders ? internalApi.listOrders(jwt) : Promise.resolve([]),
        canReadPayments ? internalApi.listPayments(jwt) : Promise.resolve([]),
        internalApi.systemHealth(jwt),
      ]);
      setProducts(prods);
      setOrders(ords);
      setPayments(pays);
      setHealth(sysHealth);

      if (role === "SUPER_ADMIN") {
        const [stf, aud] = await Promise.all([
          internalApi.listStaff(jwt),
          internalApi.listAuditLogs(jwt),
        ]);
        setStaffList(stf);
        setAuditLogs(aud);
      } else {
        setStaffList([]);
        setAuditLogs([]);
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const raw = localStorage.getItem(STAFF_SESSION_KEY);
    if (!raw) return;
    try {
      const saved = JSON.parse(raw) as { staff: Staff; token: string };
      setStaff(saved.staff);
      setToken(saved.token);
      void loadData(saved.token, saved.staff.role);
    } catch {
      localStorage.removeItem(STAFF_SESSION_KEY);
    }
  }, [loadData]);

  const handleLogin = (s: Staff, jwt: string) => {
    setStaff(s);
    setToken(jwt);
    localStorage.setItem(STAFF_SESSION_KEY, JSON.stringify({ staff: s, token: jwt }));
    void loadData(jwt, s.role);
  };

  const handleLogout = () => {
    localStorage.removeItem(STAFF_SESSION_KEY);
    setStaff(null);
    setToken("");
    navigate("/login");
  };

  const isAuthed = Boolean(staff && token);

  return (
    <Routes>
      <Route
        path="/login"
        element={isAuthed ? <Navigate to="/" replace /> : <StaffLoginPage onSuccess={handleLogin} />}
      />
      <Route
        path="/*"
        element={
          !isAuthed ? (
            <Navigate to="/login" replace />
          ) : (
            <ConsoleShell
              staff={staff!}
              refreshing={loading}
              onRefresh={() => void loadData(token, staff!.role)}
              onLogout={handleLogout}
            >
              {notice && (
                <div role="status" aria-live="polite" className="mb-4">
                  <div
                    className={`rounded-md border px-3.5 py-2.5 text-xs font-medium ${
                      notice.tone === "ok"
                        ? "border-blue-300 bg-blue-50 text-blue-900"
                        : "border-red-300 bg-red-50 text-red-900"
                    }`}
                  >
                    {notice.text}
                  </div>
                </div>
              )}

              <Routes>
                <Route
                  path="/"
                  element={
                    <OverviewPage
                      products={products}
                      orders={orders}
                      payments={payments}
                      auditLogs={auditLogs}
                      isSuperAdmin={staff!.role === "SUPER_ADMIN"}
                      loading={loading}
                      error={error}
                    />
                  }
                />
                <Route
                  path="/monitor"
                  element={
                    <MonitorPage
                      health={health}
                      orders={orders}
                      payments={payments}
                      loading={loading}
                      onRefresh={() => void loadData(token, staff!.role)}
                    />
                  }
                />
                <Route
                  path="/moderation"
                  element={
                    <ModerationPage
                      role={staff!.role}
                      products={products}
                      loading={loading}
                      onModerate={async (productId, status, reason) => {
                        try {
                          await internalApi.moderateProduct(token, productId, status, reason);
                          await loadData(token, staff!.role);
                          showNotice("ok", `Produk ${productId} diubah ke ${status}. Tercatat di audit log.`);
                        } catch (err) {
                          showNotice("err", (err as Error).message);
                        }
                      }}
                    />
                  }
                />
                <Route
                  path="/orders"
                  element={
                    <OrdersOpsPage
                      role={staff!.role}
                      orders={orders}
                      payments={payments}
                      loading={loading}
                      onOverrideStatus={async (orderId, nextStatus) => {
                        try {
                          await internalApi.overrideOrderStatus(token, orderId, nextStatus);
                          await loadData(token, staff!.role);
                          showNotice("ok", `Pesanan ${orderId} diubah ke ${nextStatus} dan dicatat di audit log.`);
                        } catch (err) {
                          showNotice("err", (err as Error).message);
                        }
                      }}
                    />
                  }
                />
                {staff!.role === "SUPER_ADMIN" && (
                  <>
                    <Route
                      path="/governance"
                      element={
                        <GovernancePage
                          currentStaffId={staff!.id}
                          staffList={staffList}
                          loading={loading}
                          onCreateStaff={async (payload) => {
                            try {
                              const created = await internalApi.createStaff(token, payload);
                              await loadData(token, staff!.role);
                              showNotice("ok", `Staf ${created.name} (${created.role}) berhasil ditambahkan.`);
                            } catch (err) {
                              showNotice("err", (err as Error).message);
                            }
                          }}
                          onToggleActive={async (staffId, active) => {
                            try {
                              await internalApi.setStaffActive(token, staffId, active);
                              await loadData(token, staff!.role);
                              showNotice("ok", `Status akses staf ${staffId} diubah menjadi ${active ? "ACTIVE" : "REVOKED"}.`);
                            } catch (err) {
                              showNotice("err", (err as Error).message);
                            }
                          }}
                        />
                      }
                    />
                    <Route path="/audit" element={<AuditLogPage logs={auditLogs} loading={loading} />} />
                  </>
                )}
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </ConsoleShell>
          )
        }
      />
    </Routes>
  );
}
