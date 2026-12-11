import type { User } from "../domain/types";

export interface BuyerAddress {
  id: string;
  label: string;
  recipient: string;
  phone: string;
  province: string;
  city: string;
  district: string;
  postalCode: string;
  detail: string;
  courierNote: string;
  isPrimary: boolean;
}

export interface BuyerBankAccount {
  bankName: string;
  accountNumber: string;
  accountHolder: string;
}

export interface BuyerProfileData {
  fullName: string;
  username: string;
  phone: string;
  birthDate: string;
  gender: "" | "Laki-laki" | "Perempuan";
  bio: string;
  addresses: BuyerAddress[];
  bank: BuyerBankAccount;
  notifOrder: boolean;
  notifShipment: boolean;
  notifPromo: boolean;
}

export interface ShopOnboardingMeta {
  shopName: string;
  slug: string;
  category: string;
  phone: string;
  description: string;
  province: string;
  city: string;
  district: string;
  postalCode: string;
  address: string;
  couriers: string[];
}

const profileKey = (userId: string) => `nusamart_buyer_profile_v2_${userId}`;
const shopMetaKey = (shopId: string) => `nusamart_shop_meta_v1_${shopId}`;

export function defaultBuyerProfile(user: User): BuyerProfileData {
  const handle = user.email.split("@")[0]?.replace(/[^a-z0-9._-]/gi, "").toLowerCase() || "pembeli";
  return {
    fullName: user.name,
    username: handle,
    phone: "",
    birthDate: "",
    gender: "",
    bio: "",
    addresses: [],
    bank: {
      bankName: "",
      accountNumber: "",
      accountHolder: user.name,
    },
    notifOrder: true,
    notifShipment: true,
    notifPromo: false,
  };
}

export function loadBuyerProfile(user: User): BuyerProfileData {
  try {
    const raw = localStorage.getItem(profileKey(user.id));
    if (!raw) return defaultBuyerProfile(user);
    const parsed = JSON.parse(raw) as Partial<BuyerProfileData>;
    return {
      ...defaultBuyerProfile(user),
      ...parsed,
      addresses: Array.isArray(parsed.addresses) ? parsed.addresses : [],
      bank: {
        ...defaultBuyerProfile(user).bank,
        ...(parsed.bank ?? {}),
      },
    };
  } catch {
    return defaultBuyerProfile(user);
  }
}

export function saveBuyerProfile(userId: string, data: BuyerProfileData): void {
  localStorage.setItem(profileKey(userId), JSON.stringify(data));
}

export function getPrimaryCity(profile: BuyerProfileData): string {
  const primary = profile.addresses.find((a) => a.isPrimary) ?? profile.addresses[0];
  return primary?.city?.trim() || "";
}

export function getProfileCompleteness(profile: BuyerProfileData): { done: number; total: number; missing: string[] } {
  const checks: Array<[boolean, string]> = [
    [Boolean(profile.fullName.trim()), "Nama lengkap"],
    [Boolean(profile.phone.trim()), "Nomor HP"],
    [Boolean(profile.birthDate.trim()), "Tanggal lahir"],
    [Boolean(profile.gender), "Jenis kelamin"],
    [profile.addresses.length > 0, "Alamat pengiriman"],
    [Boolean(profile.bank.bankName && profile.bank.accountNumber.trim()), "Rekening refund"],
  ];
  const missing = checks.filter(([ok]) => !ok).map(([, label]) => label);
  return { done: checks.length - missing.length, total: checks.length, missing };
}

export function saveShopMeta(shopId: string, meta: ShopOnboardingMeta): void {
  localStorage.setItem(shopMetaKey(shopId), JSON.stringify(meta));
}

export function loadShopMeta(shopId: string): ShopOnboardingMeta | null {
  try {
    const raw = localStorage.getItem(shopMetaKey(shopId));
    return raw ? (JSON.parse(raw) as ShopOnboardingMeta) : null;
  } catch {
    return null;
  }
}
