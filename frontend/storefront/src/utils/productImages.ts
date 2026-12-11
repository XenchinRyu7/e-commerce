import type { Product } from "../domain/types";

export function getProductImage(product: Pick<Product, "id" | "name" | "category">): string {
  const hay = `${product.id} ${product.name} ${product.category}`.toLowerCase();
  if (hay.includes("prd_001") || hay.includes("keyboard")) return "/images/keyboard.jpg";
  if (hay.includes("prd_002") || hay.includes("prd_006") || hay.includes("charger") || hay.includes("gan") || hay.includes("kabel") || hay.includes("usb")) {
    return "/images/charger.jpg";
  }
  if (hay.includes("prd_003") || hay.includes("mat") || hay.includes("desk")) return "/images/deskmat.jpg";
  if (hay.includes("prd_004") || hay.includes("prd_005") || hay.includes("light") || hay.includes("stand") || hay.includes("laptop") || hay.includes("monitor")) {
    return "/images/hero-workspace.jpg";
  }
  return "/images/keyboard.jpg";
}
