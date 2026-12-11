import { useCallback, useEffect, useMemo, useState } from "react";
import { Navigate, Route, Routes, useNavigate } from "react-router-dom";
import type {
  AuditEntry,
  ExternalUser,
  Order,
  Payment,
  Product,
  ServiceHealth,
  Shipment,
  Shop,
  Staff,
} from "./domain/types";
import { internalApi } from "./services/internalApi";
import { StaffLoginPage } from "./pages/StaffLoginPage";
import { ConsoleShell, ROLE_HOME_ROUTE } from "./components/layout/ConsoleShell";
import { OverviewPage } from "./features/overview/OverviewPage";
import { MonitorPage } from "./features/monitor/MonitorPage";
import { ModerationPage } from "./features/moderation/ModerationPage";
import { OrdersOpsPage } from "./features/orders/OrdersOpsPage";
import { GovernancePage } from "./features/governance/GovernancePage";
import { AuditLogPage } from "./features/audit/AuditLogPage";
import { FraudRiskPage } from "./features/fraud/FraudRiskPage";
import { FinanceOpsPage } from "./features/finance/FinanceOpsPage";
import { MerchandisingPage } from "./features/merchandising/MerchandisingPage";
import { LogisticsOpsPage } from "./features/logistics/LogisticsOpsPage";
import { STAFF_ROLE_LABEL } from "./utils/labels";

const STAFF_SESSION_KEY = "nusamart_internal_session_v1";

export function App() {
  const navigate = useNavigate();
  const [staff, setStaff] = useState<Staff | null>(null);
  const [token, setToken] = useState("");

  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [users, setUsers] = useState<ExternalUser[]>([]);
  const [shops, setShops] = useState<Shop[]>([]);
  const [staffList, setStaffList] = useState<Staff[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditEntry[]>([]);
  const [health, setHealth] = useState<ServiceHealth[]>([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);
  const [notice, setNotice] = useState<{ tone: "ok" | "err"; text: string } | null>(null);

  const showNotice = (tone: "ok" | "err", text: string) => {
    setNotice({ tone, text });
    window.setTimeout(() => setNotice(null), 4000);
  };

  const badges = useMemo<Record<string, number>>(
    () => ({
      "/orders": orders.filter((o) => o.status === "DISPUTED").length,
      "/finance": payments.filter((p) => p.status === "PENDING").length,
      "/logistics": shipments.filter((s) => s.status === "FAILED").length,
    }),
    [orders, payments, shipments],
  );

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
      const canReadShipments =
        role === "SUPER_ADMIN" || role === "LOGISTICS_OPS" || role === "CS_AGENT";
      const canReadUsers =
        role === "SUPER_ADMIN" || role === "FRAUD_RISK" || role === "CS_AGENT" || role === "TRUST_SAFETY";
      const canReadShops =
        role === "SUPER_ADMIN" || role === "TRUST_SAFETY" || role === "FRAUD_RISK" || role === "CATEGORY_MERCH";

      const [prods, ords, pays, ships, usrs, shps, sysHealth] = await Promise.all([
        canReadProducts ? internalApi.listProducts(jwt) : Promise.resolve([]),
        canReadOrders ? internalApi.listOrders(jwt) : Promise.resolve([]),
        canReadPayments ? internalApi.listPayments(jwt) : Promise.resolve([]),
        canReadShipments ? internalApi.listShipments(jwt) : Promise.resolve([]),
        canReadUsers ? internalApi.listUsers(jwt) : Promise.resolve([]),
        canReadShops ? internalApi.listShops(jwt) : Promise.resolve([]),
        internalApi.systemHealth(jwt),
      ]);
      setProducts(prods);
      setOrders(ords);
      setPayments(pays);
      setShipments(ships);
      setUsers(usrs);
      setShops(shps);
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
      setLastSyncedAt(new Date());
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
    navigate(ROLE_HOME_ROUTE[s.role] ?? "/", { replace: true });
  };

  const handleLogout = () => {
    localStorage.removeItem(STAFF_SESSION_KEY);
    setStaff(null);
    setToken("");
    navigate("/login");
  };

  const isAuthed = Boolean(staff && token);
  const homeRoute = staff ? ROLE_HOME_ROUTE[staff.role] : "/";

  return (
    <Routes>
      <Route
        path="/login"
        element={isAuthed ? <Navigate to={homeRoute} replace /> : <StaffLoginPage onSuccess={handleLogin} />}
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
              lastSyncedAt={lastSyncedAt}
              badges={badges}
              onRefresh={() => void loadData(token, staff!.role)}
              onLogout={handleLogout}
            >
              {notice && (
                <div
                  role="status"
                  aria-live="polite"
                  className="fixed bottom-5 right-5 z-50 flex max-w-sm items-center gap-2.5 rounded-lg border border-line bg-ink px-3.5 py-2.5 text-[13px] text-white shadow-[0_12px_32px_rgba(12,12,16,0.22)]"
                >
                  <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${notice.tone === "ok" ? "bg-[#3ccf8e]" : "bg-[#ff6b63]"}`} />
                  {notice.text}
                </div>
              )}

              <Routes>
                <Route
                  path="/"
                  element={
                    staff!.role === "SUPER_ADMIN" ? (
                      <OverviewPage
                        products={products}
                        orders={orders}
                        payments={payments}
                        shipments={shipments}
                        users={users}
                        shops={shops}
                        auditLogs={auditLogs}
                        loading={loading}
                        error={error}
                        onRetry={() => void loadData(token, staff!.role)}
                      />
                    ) : (
                      <Navigate to={homeRoute} replace />
                    )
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
                {(staff!.role === "SUPER_ADMIN" || staff!.role === "TRUST_SAFETY") && (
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
                            showNotice("ok", status === "BLOCKED" ? "Produk diblokir" : "Produk diaktifkan kembali");
                          } catch (err) {
                            showNotice("err", (err as Error).message);
                          }
                        }}
                      />
                    }
                  />
                )}
                {(staff!.role === "SUPER_ADMIN" || staff!.role === "CS_AGENT") && (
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
                            showNotice("ok", `${orderId} → ${nextStatus === "COMPLETED" ? "Selesai" : nextStatus === "CANCELLED" ? "Batal" : nextStatus}`);
                          } catch (err) {
                            showNotice("err", (err as Error).message);
                          }
                        }}
                      />
                    }
                  />
                )}
                {(staff!.role === "SUPER_ADMIN" || staff!.role === "FRAUD_RISK") && (
                  <Route
                    path="/fraud"
                    element={
                      <FraudRiskPage
                        users={users}
                        shops={shops}
                        payments={payments}
                        loading={loading}
                        onToggleUserStatus={async (userId, nextStatus) => {
                          try {
                            await internalApi.setUserStatus(token, userId, nextStatus);
                            await loadData(token, staff!.role);
                            showNotice("ok", nextStatus === "FROZEN" ? "Akun dibekukan" : "Akun dipulihkan");
                          } catch (err) {
                            showNotice("err", (err as Error).message);
                          }
                        }}
                        onToggleShopActive={async (shopId, active) => {
                          try {
                            await internalApi.setShopActive(token, shopId, active);
                            await loadData(token, staff!.role);
                            showNotice("ok", active ? "Toko diaktifkan" : "Toko disuspend");
                          } catch (err) {
                            showNotice("err", (err as Error).message);
                          }
                        }}
                      />
                    }
                  />
                )}
                {(staff!.role === "SUPER_ADMIN" || staff!.role === "FINANCE_OPS") && (
                  <Route
                    path="/finance"
                    element={<FinanceOpsPage orders={orders} payments={payments} loading={loading} />}
                  />
                )}
                {(staff!.role === "SUPER_ADMIN" || staff!.role === "CATEGORY_MERCH") && (
                  <Route
                    path="/merchandising"
                    element={
                      <MerchandisingPage
                        products={products}
                        shops={shops}
                        loading={loading}
                        onUpdateCategory={async (productId, category) => {
                          try {
                            await internalApi.updateProductCategory(token, productId, category);
                            await loadData(token, staff!.role);
                            showNotice("ok", `Kategori diubah ke ${category}`);
                          } catch (err) {
                            showNotice("err", (err as Error).message);
                          }
                        }}
                      />
                    }
                  />
                )}
                {(staff!.role === "SUPER_ADMIN" || staff!.role === "LOGISTICS_OPS") && (
                  <Route
                    path="/logistics"
                    element={<LogisticsOpsPage shipments={shipments} orders={orders} loading={loading} />}
                  />
                )}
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
                              showNotice("ok", `${created.name} ditambahkan sebagai ${STAFF_ROLE_LABEL[created.role]}`);
                            } catch (err) {
                              showNotice("err", (err as Error).message);
                            }
                          }}
                          onToggleActive={async (staffId, active) => {
                            try {
                              await internalApi.setStaffActive(token, staffId, active);
                              await loadData(token, staff!.role);
                              showNotice("ok", active ? "Akses dipulihkan" : "Akses dicabut");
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
                <Route path="*" element={<Navigate to={homeRoute} replace />} />
              </Routes>
            </ConsoleShell>
          )
        }
      />
    </Routes>
  );
}
