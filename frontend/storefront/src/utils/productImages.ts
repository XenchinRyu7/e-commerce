import type { Product } from "../domain/types";

export function getProductImage(product: Pick<Product, "id" | "name" | "category">): string {
  const hay = `${product.id} ${product.name} ${product.category}`.toLowerCase();
  if (hay.includes("prd_001") || hay.includes("keyboard")) return "/images/keyboard.jpg";
  if (hay.includes("prd_002") || hay.includes("charger") || hay.includes("gan") || hay.includes("usb")) return "/images/charger.jpg";
  if (hay.includes("prd_003") || hay.includes("mat") || hay.includes("desk") || hay.includes("workspace")) return "/images/deskmat.jpg";
  return "/images/keyboard.jpg";
}
