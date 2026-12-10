import type {
  ApiEnvelope,
  Cart,
  CartItem,
  Order,
  Payment,
  Product,
  Shipment,
  ShippingRate,
  User,
} from "../domain/types";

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
  // Cluster 1: Auth
  register: (payload: { name: string; email: string; password: string }) =>
    request<{ user: User; access_token: string }>("/api/v1/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  login: (email: string, password: string) =>
    request<{ user: User; access_token: string }>("/api/v1/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),

  upgradeToMitra: (token: string, payload: { shop_name: string; shop_city: string }) =>
    request<{ user: User; access_token: string }>(
      "/api/v1/auth/upgrade-mitra",
      { method: "POST", body: JSON.stringify(payload) },
      token
    ),

  // Cluster 2: Catalog
  listProducts: () => request<Product[]>("/api/v1/products"),

  createProduct: (
    token: string,
    payload: { name: string; category: string; description: string; price_idr: number; stock: number }
  ) =>
    request<Product>(
      "/api/v1/products",
      { method: "POST", body: JSON.stringify(payload) },
      token
    ),

  // Cluster 3: Cart & Order
  getCart: (token: string) => request<Cart>("/api/v1/cart", {}, token),

  addToCart: (token: string, item: CartItem) =>
    request<Cart>("/api/v1/cart/items", { method: "POST", body: JSON.stringify(item) }, token),

  removeFromCart: (token: string, productId: string) =>
    request<Cart>(`/api/v1/cart/items/${productId}`, { method: "DELETE" }, token),

  clearCart: (token: string) => request<{ status: string }>("/api/v1/cart", { method: "DELETE" }, token),

  createOrder: (token: string, productId: string, quantity: number) =>
    request<Order>(
      "/api/v1/orders",
      { method: "POST", body: JSON.stringify({ product_id: productId, quantity }) },
      token
    ),

  listOrders: (token: string) => request<Order[]>("/api/v1/orders", {}, token),

  // Cluster 4: Payment & Escrow
  createPayment: (token: string, payload: { order_id: string; method: string; amount_idr: number }) =>
    request<Payment>("/api/v1/payments", { method: "POST", body: JSON.stringify(payload) }, token),

  listPayments: (token: string) => request<Payment[]>("/api/v1/payments", {}, token),

  confirmPayment: (token: string, paymentId: string) =>
    request<Payment>(`/api/v1/payments/${paymentId}/pay`, { method: "POST" }, token),

  // Cluster 5: Shipping
  listShippingRates: () => request<ShippingRate[]>("/api/v1/shipping/rates"),

  listShipments: () => request<Shipment[]>("/api/v1/shipping/shipments"),

  requestPickup: (token: string, orderId: string, courierCode: string) =>
    request<Shipment>(
      "/api/v1/shipping/shipments",
      { method: "POST", body: JSON.stringify({ order_id: orderId, courier_code: courierCode }) },
      token
    ),

  // Internal Admin Gateway (:8090 via /internal proxy)
  moderateProduct: (token: string, productId: string, status: "ACTIVE" | "BLOCKED", reason: string) =>
    request<Product>(
      `/internal/v1/products/${productId}/moderate`,
      { method: "PATCH", body: JSON.stringify({ status, reason }) },
      token
    ),
};
