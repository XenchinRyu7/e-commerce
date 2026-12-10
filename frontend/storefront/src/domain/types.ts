export interface User {
  id: string;
  name: string;
  email: string;
  role: "CUSTOMER" | "MITRA" | "ADMIN" | "CS_AGENT" | "MODERATOR";
  shop_name?: string;
  shop_city?: string;
}

export interface Product {
  id: string;
  merchant_id: string;
  name: string;
  category: string;
  description: string;
  price_idr: number;
  stock: number;
  status: "ACTIVE" | "BLOCKED";
}

export interface CartItem {
  product_id: string;
  product_name: string;
  price_idr: number;
  quantity: number;
}

export interface Cart {
  buyer_id: string;
  items: CartItem[];
  total_idr: number;
  total_items: number;
}

export interface Order {
  id: string;
  buyer_id: string;
  product_id: string;
  product_name: string;
  quantity: number;
  unit_price_idr: number;
  total_price_idr: number;
  status: "PENDING_PAYMENT" | "PROCESSING" | "SHIPPED" | "DELIVERED" | "COMPLETED" | "CANCELLED" | "DISPUTED";
  created_at: string;
}

export interface Payment {
  id: string;
  order_id: string;
  method: string;
  virtual_number: string;
  amount_idr: number;
  status: "PENDING" | "PAID" | "EXPIRED";
  escrow_status: string;
  created_at: string;
  paid_at?: string;
}

export interface ShippingRate {
  code: string;
  courier: string;
  service: string;
  eta_days: string;
  cost_idr: number;
}

export interface Shipment {
  id: string;
  order_id: string;
  courier: string;
  awb_number: string;
  cost_idr: number;
  status: string;
  created_at: string;
}

export interface ApiEnvelope<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
  };
}
