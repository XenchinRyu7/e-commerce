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
    throw new Error(json.error?.message ?? `Permintaan gagal (${res.status})`);
  }
  return json.data as T;
}

// Public DMZ API client. Targets only public-api-gateway (/api/v1/*).
export const api = {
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

  listProducts: () => request<Product[]>("/api/v1/products"),

  createProduct: (
    token: string,
    payload: { name: string; category: string; description: string; price_idr: number; stock: number }
  ) =>
    request<Product>("/api/v1/products", { method: "POST", body: JSON.stringify(payload) }, token),

  listMitraProducts: (token: string) => request<Product[]>("/api/v1/mitra/products", {}, token),

  updateMitraProduct: (
    token: string,
    productId: string,
    payload: { name?: string; category?: string; description?: string; price_idr?: number; stock?: number }
  ) =>
    request<Product>(`/api/v1/mitra/products/${productId}`, { method: "PATCH", body: JSON.stringify(payload) }, token),

  deleteMitraProduct: (token: string, productId: string) =>
    request<{ deleted: string }>(`/api/v1/mitra/products/${productId}`, { method: "DELETE" }, token),

  listMitraOrders: (token: string) => request<Order[]>("/api/v1/mitra/orders", {}, token),

  updateOrderStatus: (token: string, orderId: string, status: Order["status"]) =>
    request<Order>(`/api/v1/orders/${orderId}/status`, { method: "PATCH", body: JSON.stringify({ status }) }, token),

  getCart: (token: string) => request<Cart>("/api/v1/cart", {}, token),

  addToCart: (token: string, item: CartItem) =>
    request<Cart>("/api/v1/cart/items", { method: "POST", body: JSON.stringify(item) }, token),

  removeFromCart: (token: string, productId: string) =>
    request<Cart>(`/api/v1/cart/items/${productId}`, { method: "DELETE" }, token),

  clearCart: (token: string) => request<{ status: string }>("/api/v1/cart", { method: "DELETE" }, token),

  createOrder: (token: string, productId: string, quantity: number) =>
    request<Order>("/api/v1/orders", { method: "POST", body: JSON.stringify({ product_id: productId, quantity }) }, token),

  listOrders: (token: string) => request<Order[]>("/api/v1/orders", {}, token),

  createPayment: (token: string, payload: { order_id: string; method: string; amount_idr: number }) =>
    request<Payment>("/api/v1/payments", { method: "POST", body: JSON.stringify(payload) }, token),

  listPayments: (token: string) => request<Payment[]>("/api/v1/payments", {}, token),

  confirmPayment: (token: string, paymentId: string) =>
    request<Payment>(`/api/v1/payments/${paymentId}/pay`, { method: "POST" }, token),

  listShippingRates: () => request<ShippingRate[]>("/api/v1/shipping/rates"),

  listShipments: () => request<Shipment[]>("/api/v1/shipping/shipments"),

  requestPickup: (token: string, orderId: string, courierCode: string) =>
    request<Shipment>(
      "/api/v1/shipping/shipments",
      { method: "POST", body: JSON.stringify({ order_id: orderId, courier_code: courierCode }) },
      token
    ),
};
