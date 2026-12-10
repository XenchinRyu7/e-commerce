export type StaffRole = "SUPER_ADMIN" | "TRUST_SAFETY" | "CS_AGENT" | "FINANCE_OPS";

export interface Staff {
  id: string;
  name: string;
  email: string;
  role: StaffRole;
  active: boolean;
  created_at: string;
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

export interface Payment {
  id: string;
  order_id: string;
  buyer_id: string;
  method: string;
  virtual_number: string;
  amount_idr: number;
  status: string;
  escrow_status: string;
  created_at: string;
}

export interface AuditEntry {
  id: string;
  actor_id: string;
  actor_role: string;
  method: string;
  path: string;
  status: number;
  created_at: string;
}

export interface ServiceHealth {
  name: string;
  zone: string;
  status: "UP" | "DOWN";
  latency_ms: number;
  checked_at: string;
}

export interface ApiEnvelope<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
  };
}
