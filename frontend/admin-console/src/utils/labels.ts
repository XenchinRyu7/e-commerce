import type { StaffRole } from "../domain/types";

export type Tone = "neutral" | "info" | "warn" | "danger" | "ok";

type Entry = { label: string; tone: Tone };

const ORDER: Record<string, Entry> = {
  PENDING_PAYMENT: { label: "Menunggu bayar", tone: "warn" },
  PROCESSING: { label: "Diproses", tone: "info" },
  SHIPPED: { label: "Dikirim", tone: "info" },
  DELIVERED: { label: "Tiba", tone: "ok" },
  COMPLETED: { label: "Selesai", tone: "ok" },
  DISPUTED: { label: "Sengketa", tone: "danger" },
  CANCELLED: { label: "Batal", tone: "neutral" },
};

const PAYMENT: Record<string, Entry> = {
  PAID: { label: "Lunas", tone: "ok" },
  PENDING: { label: "Menunggu", tone: "warn" },
  FAILED: { label: "Gagal", tone: "danger" },
  EXPIRED: { label: "Kedaluwarsa", tone: "neutral" },
};

const ESCROW: Record<string, Entry> = {
  HELD: { label: "Ditahan", tone: "info" },
  HELD_IN_ESCROW: { label: "Ditahan", tone: "info" },
  DISPUTED_HOLD: { label: "Ditahan · sengketa", tone: "danger" },
  RELEASED: { label: "Dicairkan", tone: "ok" },
  RELEASED_TO_MERCHANT: { label: "Dicairkan", tone: "ok" },
  WAITING_PAYMENT: { label: "Belum dibayar", tone: "neutral" },
  REFUNDED: { label: "Refund", tone: "warn" },
};

const SHIPMENT: Record<string, Entry> = {
  PICKUP_REQUESTED: { label: "Menunggu pickup", tone: "warn" },
  IN_TRANSIT: { label: "Dalam perjalanan", tone: "info" },
  DELIVERED: { label: "Terkirim", tone: "ok" },
  FAILED: { label: "Gagal kirim", tone: "danger" },
};

const ACCOUNT: Record<string, Entry> = {
  ACTIVE: { label: "Aktif", tone: "ok" },
  FROZEN: { label: "Dibekukan", tone: "danger" },
  BLOCKED: { label: "Diblokir", tone: "danger" },
  REVOKED: { label: "Dicabut", tone: "neutral" },
};

const DOMAINS = { order: ORDER, payment: PAYMENT, escrow: ESCROW, shipment: SHIPMENT, account: ACCOUNT };
export type StateDomain = keyof typeof DOMAINS;

export function stateOf(domain: StateDomain, value: string | undefined): Entry {
  if (!value) return { label: "—", tone: "neutral" };
  return DOMAINS[domain][value] ?? { label: value.replace(/_/g, " ").toLowerCase(), tone: "neutral" };
}

export const STAFF_ROLE_LABEL: Record<StaffRole, string> = {
  SUPER_ADMIN: "Super Admin",
  CS_AGENT: "CS Resolusi",
  TRUST_SAFETY: "Trust & Safety",
  FRAUD_RISK: "Fraud & Risk",
  FINANCE_OPS: "Finance",
  CATEGORY_MERCH: "Merchandising",
  LOGISTICS_OPS: "Logistik",
};

const ACCOUNT_ROLE_LABEL: Record<string, string> = {
  BUYER: "Pembeli",
  SELLER: "Penjual",
  SELLER_OWNER: "Owner toko",
  SELLER_CATALOG_ADMIN: "Admin katalog",
  SELLER_WAREHOUSE_ADMIN: "Admin gudang",
  SELLER_CHAT_ADMIN: "Admin chat",
};

export const accountRoleLabel = (role?: string) => (role ? ACCOUNT_ROLE_LABEL[role] ?? role : "—");

export const paymentMethodLabel = (m: string) => m.replace("VA_", "VA ").replace(/_/g, " ");
