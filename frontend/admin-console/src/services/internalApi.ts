import type {
  ApiEnvelope,
  AuditEntry,
  ExternalUser,
  Order,
  Payment,
  Product,
  RolePolicy,
  ServiceHealth,
  Shipment,
  Shop,
  Staff,
  StaffRole,
} from "../domain/types";

const BASE = import.meta.env.VITE_INTERNAL_API_BASE_URL ?? "";

async function req<T>(path: string, options: RequestInit = {}, token?: string): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`${BASE}${path}`, { ...options, headers });
  const json = (await res.json()) as ApiEnvelope<T>;
  if (!res.ok || !json.success) {
    throw new Error(json.error?.message ?? `Permintaan gagal (${res.status})`);
  }
  return json.data as T;
}

// Internal Operations API client. Talks exclusively to internal-admin-gateway (/internal/v1/*).
export const internalApi = {
  login: (email: string, password: string) =>
    req<{ staff: Staff; access_token: string; expires_at: number }>("/internal/v1/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),

  me: (token: string) => req<Staff>("/internal/v1/auth/me", {}, token),

  rbacMatrix: (token: string) => req<RolePolicy[]>("/internal/v1/rbac/matrix", {}, token),

  listUsers: (token: string) => req<ExternalUser[]>("/internal/v1/users", {}, token),

  setUserStatus: (token: string, userId: string, status: "ACTIVE" | "FROZEN") =>
    req<ExternalUser>(`/internal/v1/users/${userId}/status`, { method: "PATCH", body: JSON.stringify({ status }) }, token),

  listShops: (token: string) => req<Shop[]>("/internal/v1/shops", {}, token),

  setShopActive: (token: string, shopId: string, active: boolean) =>
    req<Shop>(`/internal/v1/shops/${shopId}/status`, { method: "PATCH", body: JSON.stringify({ active }) }, token),

  listProducts: (token: string) => req<Product[]>("/internal/v1/products", {}, token),

  moderateProduct: (token: string, productId: string, status: "ACTIVE" | "BLOCKED", reason: string) =>
    req<Product>(
      `/internal/v1/products/${productId}/moderate`,
      { method: "PATCH", body: JSON.stringify({ status, reason }) },
      token
    ),

  updateProductCategory: (token: string, productId: string, category: string) =>
    req<Product>(`/internal/v1/products/${productId}/category`, { method: "PATCH", body: JSON.stringify({ category }) }, token),

  listOrders: (token: string) => req<Order[]>("/internal/v1/orders", {}, token),

  overrideOrderStatus: (token: string, orderId: string, status: string) =>
    req<Order>(`/internal/v1/orders/${orderId}/status`, { method: "PATCH", body: JSON.stringify({ status }) }, token),

  listPayments: (token: string) => req<Payment[]>("/internal/v1/payments", {}, token),

  listShipments: (token: string) => req<Shipment[]>("/internal/v1/shipments", {}, token),

  listStaff: (token: string) => req<Staff[]>("/internal/v1/staff", {}, token),

  createStaff: (token: string, payload: { name: string; email: string; password: string; role: StaffRole }) =>
    req<Staff>("/internal/v1/staff", { method: "POST", body: JSON.stringify(payload) }, token),

  setStaffActive: (token: string, staffId: string, active: boolean) =>
    req<Staff>(`/internal/v1/staff/${staffId}/status`, { method: "PATCH", body: JSON.stringify({ active }) }, token),

  setStaffRole: (token: string, staffId: string, role: StaffRole) =>
    req<Staff>(`/internal/v1/staff/${staffId}/role`, { method: "PATCH", body: JSON.stringify({ role }) }, token),

  listAuditLogs: (token: string, limit = 100) =>
    req<AuditEntry[]>(`/internal/v1/audit-logs?limit=${limit}`, {}, token),

  systemHealth: (token: string) => req<ServiceHealth[]>("/internal/v1/system/health", {}, token),
};
