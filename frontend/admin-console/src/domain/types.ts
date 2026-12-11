export type StaffRole =
  | "SUPER_ADMIN"
  | "CS_AGENT"
  | "TRUST_SAFETY"
  | "FRAUD_RISK"
  | "FINANCE_OPS"
  | "CATEGORY_MERCH"
  | "LOGISTICS_OPS";

export interface RolePolicy {
  role: StaffRole;
  label: string;
  description: string;
  allowed_dashboards: string[];
  permissions: string[];
}

export interface Staff {
  id: string;
  name: string;
  email: string;
  role: StaffRole;
  active: boolean;
  permissions?: string[];
  allowed_dashboards?: string[];
  created_at: string;
}

export interface ExternalUser {
  id: string;
  name: string;
  email: string;
  role: "BUYER" | "SELLER";
  status: "ACTIVE" | "FROZEN";
  active_shop_id?: string;
  active_shop_role?: string;
  created_at: string;
}

export interface Shop {
  id: string;
  name: string;
  city: string;
  tier: "REGULAR" | "OFFICIAL_STORE";
  owner_user_id: string;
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
  merchant_id?: string;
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

export interface Shipment {
  id: string;
  order_id: string;
  courier: string;
  awb_number: string;
  cost_idr: number;
  status: string;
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
