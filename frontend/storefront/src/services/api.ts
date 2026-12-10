import type { ApiEnvelope, Order, Product, User } from "../domain/types";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "";

async function request<T>(path: string, options: RequestInit = {}, token?: string): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const json = (await res.json()) as ApiEnvelope<T>;
  if (!res.ok || !json.success) {
    throw new Error(json.error?.message ?? `Request failed (${res.status})`);
  }
  return json.data as T;
}

export const api = {
  login: (email: string, password: string) =>
    request<{ user: User; access_token: string }>("/api/v1/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),

  listProducts: () => request<Product[]>("/api/v1/products"),

  createOrder: (token: string, productId: string, quantity: number) =>
    request<Order>(
      "/api/v1/orders",
      {
        method: "POST",
        body: JSON.stringify({ product_id: productId, quantity }),
      },
      token
    ),

  listOrders: (token: string) => request<Order[]>("/api/v1/orders", {}, token),
};
