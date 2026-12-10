export interface User {
  id: string;
  name: string;
  email: string;
  role: "BUYER" | "SELLER" | "CS_AGENT" | "MODERATOR" | "SUPER_ADMIN";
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

export interface Order {
  id: string;
  buyer_id: string;
  product_id: string;
  product_name: string;
  quantity: number;
  unit_price_idr: number;
  total_price_idr: number;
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
