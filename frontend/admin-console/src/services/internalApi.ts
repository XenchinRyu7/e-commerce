import type { ApiEnvelope, AuditEntry, Order, Payment, Product, Staff } from "../domain/types";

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

  listProducts: (token: string) => req<Product[]>("/internal/v1/products", {}, token),

  moderateProduct: (token: string, productId: string, status: "ACTIVE" | "BLOCKED", reason: string) =>
    req<Product>(
      `/internal/v1/products/${productId}/moderate`,
      { method: "PATCH", body: JSON.stringify({ status, reason }) },
      token
    ),

  listOrders: (token: string) => req<Order[]>("/internal/v1/orders", {}, token),

  listPayments: (token: string) => req<Payment[]>("/internal/v1/payments", {}, token),

  listStaff: (token: string) => req<Staff[]>("/internal/v1/staff", {}, token),

  listAuditLogs: (token: string, limit = 100) =>
    req<AuditEntry[]>(`/internal/v1/audit-logs?limit=${limit}`, {}, token),
};
