import { useEffect, useState } from "react";
import { Navigate, NavLink, Route, Routes, useNavigate } from "react-router-dom";
import { Home, Package, ShoppingCart, User as UserIcon } from "lucide-react";
import type { Cart, Order, Payment, Product, Shipment, ShippingRate, ShopMember, User } from "./domain/types";
import { api } from "./services/api";
import { LoginPage } from "./pages/LoginPage";
import { RegisterPage } from "./pages/RegisterPage";
import { Navbar } from "./components/layout/Navbar";
import { CatalogView } from "./features/catalog/CatalogView";
import { CartDrawer } from "./features/cart/CartDrawer";
import { OrdersView } from "./features/orders/OrdersView";
import { ProfileView } from "./features/profile/ProfileView";
import { SellerCenterView } from "./features/mitra/SellerCenterView";
import { OpenShopView } from "./features/mitra/OpenShopView";
import { ProductDetailDrawer } from "./components/ui/ProductDetailDrawer";

const SESSION_KEY = "nusamart_session_v1";
const WISHLIST_KEY = "nusamart_wishlist_v1";
const VOUCHERS_KEY = "nusamart_vouchers_v1";

export function App() {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState("");
  const [search, setSearch] = useState("");
  const [cartOpen, setCartOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const [products, setProducts] = useState<Product[]>([]);
  const [sellerProducts, setSellerProducts] = useState<Product[]>([]);
  const [sellerOrders, setSellerOrders] = useState<Order[]>([]);
  const [shopMembers, setShopMembers] = useState<ShopMember[]>([]);
  const [cart, setCart] = useState<Cart>({ buyer_id: "", items: [], total_idr: 0, total_items: 0 });
  const [orders, setOrders] = useState<Order[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [rates, setRates] = useState<ShippingRate[]>([]);
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [selectedCourier, setSelectedCourier] = useState("JNE_REG");
  const [selectedPayment, setSelectedPayment] = useState("VA_BCA");
  const [appliedVoucher, setAppliedVoucher] = useState("");
  const [wishlist, setWishlist] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(WISHLIST_KEY) || "[]") as string[];
    } catch {
      return [];
    }
  });
  const [claimedVouchers, setClaimedVouchers] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(VOUCHERS_KEY) || "[]") as string[];
    } catch {
      return [];
    }
  });

  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [checkoutBusy, setCheckoutBusy] = useState(false);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const notify = (type: "ok" | "err", text: string) => {
    setToast({ type, text });
    window.setTimeout(() => setToast(null), 4000);
  };

  const toggleWishlist = (productId: string) => {
    setWishlist((prev) => {
      const next = prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId];
      localStorage.setItem(WISHLIST_KEY, JSON.stringify(next));
      return next;
    });
  };

  const claimVoucher = (code: string) => {
    setClaimedVouchers((prev) => {
      if (prev.includes(code)) {
        notify("ok", `Voucher ${code} sudah diklaim. Gunakan di keranjang saat checkout.`);
        return prev;
      }
      const next = [...prev, code];
      localStorage.setItem(VOUCHERS_KEY, JSON.stringify(next));
      setAppliedVoucher(code);
      notify("ok", `Voucher ${code} berhasil diklaim dan siap dipakai saat checkout.`);
      return next;
    });
  };

  const handleAddToCart = async (p: Product, quantity = 1) => {
    try {
      const updated = await api.addToCart(token, {
        product_id: p.id,
        product_name: p.name,
        price_idr: p.price_idr,
        quantity,
      });
      setCart(updated);
      notify("ok", `Ditambahkan ke keranjang: ${p.name} (x${quantity})`);
    } catch (err) {
      notify("err", (err as Error).message);
    }
  };

  const refreshAll = async (jwt: string, currentUser?: User | null) => {
    setLoading(true);
    setLoadError("");
    try {
      const [prods, shippingRates, c, o, p, s] = await Promise.all([
        api.listProducts(),
        api.listShippingRates(),
        api.getCart(jwt),
        api.listOrders(jwt),
        api.listPayments(jwt),
        api.listShipments(jwt),
      ]);
      setProducts(prods);
      setRates(shippingRates);
      setCart(c);
      setOrders(o);
      setPayments(p);
      setShipments(s);

      const targetUser = currentUser ?? user;
      const perms = targetUser?.permissions ?? [];
      if (targetUser?.role === "SELLER") {
        const canReadCatalog = perms.length === 0 || perms.includes("shop:catalog:read");
        const canReadOrders = perms.length === 0 || perms.includes("shop:orders:read");
        const shopId = targetUser.active_shop_id;
        const [mp, mo, mbrs] = await Promise.all([
          canReadCatalog ? api.listSellerProducts(jwt) : Promise.resolve([]),
          canReadOrders ? api.listSellerOrders(jwt) : Promise.resolve([]),
          shopId ? api.listShopMembers(jwt, shopId).catch(() => []) : Promise.resolve([]),
        ]);
        setSellerProducts(mp);
        setSellerOrders(mo);
        setShopMembers(mbrs);
      } else {
        setSellerProducts([]);
        setSellerOrders([]);
        setShopMembers([]);
      }
    } catch (err) {
      setLoadError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return;
    try {
      const saved = JSON.parse(raw) as { user: User; token: string };
      setUser(saved.user);
      setToken(saved.token);
      void refreshAll(saved.token, saved.user);
    } catch {
      localStorage.removeItem(SESSION_KEY);
    }
  }, []);

  const persistSession = (u: User, jwt: string) => {
    setUser(u);
    setToken(jwt);
    localStorage.setItem(SESSION_KEY, JSON.stringify({ user: u, token: jwt }));
    void refreshAll(jwt, u);
  };

  const handleLogout = () => {
    localStorage.removeItem(SESSION_KEY);
    setUser(null);
    setToken("");
    navigate("/login");
  };

  const isAuthed = Boolean(user && token);

  const renderSellerCenter = () =>
    user!.role === "SELLER" ? (
      <>
        {toast && (
          <div role="status" aria-live="polite" className="fixed bottom-4 right-4 z-50 max-w-md">
            <div
              className={`rounded-lg border px-4 py-3 text-xs font-semibold shadow-lg ${
                toast.type === "ok"
                  ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                  : "border-red-300 bg-red-50 text-red-900"
              }`}
            >
              {toast.text}
            </div>
          </div>
        )}
        <SellerCenterView
          user={user!}
          products={sellerProducts}
          orders={sellerOrders}
          shipments={shipments}
          members={shopMembers}
          onCreateProduct={async (payload) => {
            try {
              await api.createProduct(token, payload);
              await refreshAll(token, user);
              notify("ok", "Produk berhasil dipublikasikan ke katalog.");
            } catch (err) {
              notify("err", (err as Error).message);
            }
          }}
          onUpdateProduct={async (id, payload) => {
            try {
              await api.updateSellerProduct(token, id, payload);
              await refreshAll(token, user);
              notify("ok", `SKU ${id} berhasil diperbarui.`);
            } catch (err) {
              notify("err", (err as Error).message);
            }
          }}
          onDeleteProduct={async (id) => {
            try {
              await api.deleteSellerProduct(token, id);
              await refreshAll(token, user);
              notify("ok", `SKU ${id} dihapus dari katalog.`);
            } catch (err) {
              notify("err", (err as Error).message);
            }
          }}
          onDispatchOrder={async (orderId) => {
            try {
              const ship = await api.requestSellerPickup(token, orderId, selectedCourier);
              await refreshAll(token, user);
              notify("ok", `Resi ${ship.awb_number} diterbitkan (${ship.courier}).`);
            } catch (err) {
              notify("err", (err as Error).message);
            }
          }}
          onMarkDelivered={async (orderId) => {
            try {
              await api.updateSellerOrderStatus(token, orderId, "DELIVERED");
              await refreshAll(token, user);
              notify("ok", `Pesanan ${orderId} ditandai tiba.`);
            } catch (err) {
              notify("err", (err as Error).message);
            }
          }}
          onAddMember={async (email, role) => {
            try {
              await api.addShopMember(token, user!.active_shop_id!, { email, role });
              await refreshAll(token, user);
              notify("ok", `${email} ditambahkan sebagai ${role}.`);
            } catch (err) {
              notify("err", (err as Error).message);
            }
          }}
          onUpdateMemberRole={async (memberId, role) => {
            try {
              await api.updateShopMember(token, user!.active_shop_id!, memberId, { role });
              await refreshAll(token, user);
              notify("ok", `Sub-role anggota diperbarui menjadi ${role}.`);
            } catch (err) {
              notify("err", (err as Error).message);
            }
          }}
          onRemoveMember={async (memberId) => {
            try {
              await api.removeShopMember(token, user!.active_shop_id!, memberId);
              await refreshAll(token, user);
              notify("ok", "Anggota dihapus dari tim toko.");
            } catch (err) {
              notify("err", (err as Error).message);
            }
          }}
          onWithdrawRequest={(amount, bank) => {
            notify("ok", `Permintaan tarik saldo Rp ${amount.toLocaleString("id-ID")} ke ${bank} sedang diproses.`);
          }}
          onLogout={handleLogout}
        />
      </>
    ) : (
      <Navigate to="/open-shop" replace />
    );

  return (
    <Routes>
      <Route
        path="/login"
        element={isAuthed ? <Navigate to={user!.role === "SELLER" ? "/seller" : "/"} replace /> : <LoginPage onSuccess={persistSession} />}
      />
      <Route
        path="/register"
        element={isAuthed ? <Navigate to="/" replace /> : <RegisterPage onSuccess={persistSession} />}
      />

      {/* Dedicated Full-Bleed Seller Center routes */}
      <Route path="/seller" element={!isAuthed ? <Navigate to="/login" replace /> : renderSellerCenter()} />
      <Route path="/mitra" element={!isAuthed ? <Navigate to="/login" replace /> : renderSellerCenter()} />

      {/* Public Buyer Storefront Shell */}
      <Route
        path="/*"
        element={
          !isAuthed ? (
            <Navigate to="/login" replace />
          ) : (
            <div className="min-h-screen bg-[#F9FAFB] text-[#111827]">
              <Navbar
                user={user!}
                search={search}
                cartCount={cart.total_items}
                orderCount={orders.length}
                wishlistCount={wishlist.length}
                onSearchChange={setSearch}
                onOpenCart={() => setCartOpen(true)}
                onLogout={handleLogout}
              />

              {toast && (
                <div role="status" aria-live="polite" className="mx-auto max-w-6xl px-4 pt-4 sm:px-6">
                  <div
                    className={`rounded-lg border px-4 py-2.5 text-xs font-medium ${
                      toast.type === "ok"
                        ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                        : "border-red-300 bg-red-50 text-red-900"
                    }`}
                  >
                    {toast.text}
                  </div>
                </div>
              )}

              <main className="mx-auto max-w-6xl px-4 py-5 pb-20 sm:px-6 sm:py-6 md:pb-8">
                <Routes>
                  <Route
                    path="/"
                    element={
                      <CatalogView
                        products={products}
                        loading={loading}
                        error={loadError}
                        search={search}
                        wishlist={wishlist}
                        claimedVouchers={claimedVouchers}
                        onToggleWishlist={toggleWishlist}
                        onClaimVoucher={claimVoucher}
                        onSelectProduct={setSelectedProduct}
                        onRetry={() => void refreshAll(token)}
                        onAddToCart={(p) => void handleAddToCart(p, 1)}
                      />
                    }
                  />
                  <Route
                    path="/orders"
                    element={
                      <OrdersView
                        orders={orders}
                        payments={payments}
                        shipments={shipments}
                        loading={loading}
                        error={loadError}
                        onRetry={() => void refreshAll(token)}
                        onConfirmPayment={async (payId) => {
                          try {
                            await api.confirmPayment(token, payId);
                            await refreshAll(token);
                            notify("ok", "Pembayaran berhasil. Dana ditahan di escrow dan pesanan diproses.");
                          } catch (err) {
                            notify("err", (err as Error).message);
                          }
                        }}
                        onDispatchShipment={async (orderId) => {
                          try {
                            const ship = await api.requestPickup(token, orderId, selectedCourier);
                            await refreshAll(token);
                            notify("ok", `Pickup kurir ${ship.courier} berhasil. Resi: ${ship.awb_number}`);
                          } catch (err) {
                            notify("err", (err as Error).message);
                          }
                        }}
                        onNotify={notify}
                      />
                    }
                  />
                  <Route
                    path="/profile"
                    element={
                      <ProfileView
                        user={user!}
                        orders={orders}
                        products={products}
                        wishlist={wishlist}
                        onToggleWishlist={toggleWishlist}
                        onAddToCart={(p) => void handleAddToCart(p, 1)}
                      />
                    }
                  />
                  <Route
                    path="/open-shop"
                    element={
                      user!.role === "SELLER" ? (
                        <Navigate to="/seller" replace />
                      ) : (
                        <OpenShopView
                          onUpgrade={async (shopName, shopCity) => {
                            try {
                              const res = await api.openShop(token, {
                                shop_name: shopName,
                                shop_city: shopCity,
                              });
                              persistSession(res.user, res.access_token);
                              navigate("/seller", { replace: true });
                              notify("ok", `Toko "${shopName}" aktif. Akun Anda kini berstatus Owner Toko.`);
                            } catch (err) {
                              notify("err", (err as Error).message);
                            }
                          }}
                        />
                      )
                    }
                  />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </main>

              {/* Mobile-First Bottom Navigation Bar */}
              <nav
                aria-label="Navigasi seluler"
                className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-[#E5E7EB] bg-white md:hidden"
              >
                <NavLink
                  to="/"
                  end
                  className={({ isActive }) =>
                    `flex flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-semibold ${
                      isActive ? "text-[#008A48]" : "text-[#6B7280]"
                    }`
                  }
                >
                  <Home className="h-4 w-4" />
                  <span>Beranda</span>
                </NavLink>
                <NavLink
                  to="/orders"
                  className={({ isActive }) =>
                    `flex flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-semibold ${
                      isActive ? "text-[#008A48]" : "text-[#6B7280]"
                    }`
                  }
                >
                  <Package className="h-4 w-4" />
                  <span>Transaksi</span>
                </NavLink>
                <button
                  type="button"
                  onClick={() => setCartOpen(true)}
                  className="relative flex flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-semibold text-[#6B7280]"
                >
                  <ShoppingCart className="h-4 w-4" />
                  <span>Keranjang{cart.total_items > 0 ? ` (${cart.total_items})` : ""}</span>
                </button>
                <NavLink
                  to="/profile"
                  className={({ isActive }) =>
                    `flex flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-semibold ${
                      isActive ? "text-[#008A48]" : "text-[#6B7280]"
                    }`
                  }
                >
                  <UserIcon className="h-4 w-4" />
                  <span>Profil</span>
                </NavLink>
              </nav>

              <ProductDetailDrawer
                product={selectedProduct}
                wished={selectedProduct ? wishlist.includes(selectedProduct.id) : false}
                onClose={() => setSelectedProduct(null)}
                onToggleWishlist={toggleWishlist}
                onAddToCart={(p, qty) => void handleAddToCart(p, qty)}
              />

              <CartDrawer
                open={cartOpen}
                cart={cart}
                rates={rates}
                selectedCourier={selectedCourier}
                selectedPayment={selectedPayment}
                claimedVouchers={claimedVouchers}
                appliedVoucher={appliedVoucher}
                submitting={checkoutBusy}
                onClose={() => setCartOpen(false)}
                onSelectCourier={setSelectedCourier}
                onSelectPayment={setSelectedPayment}
                onSelectVoucher={setAppliedVoucher}
                onRemoveItem={async (productId) => {
                  try {
                    const updated = await api.removeFromCart(token, productId);
                    setCart(updated);
                  } catch (err) {
                    notify("err", (err as Error).message);
                  }
                }}
                onCheckout={async (discountIdr) => {
                  if (cart.items.length === 0) return;
                  setCheckoutBusy(true);
                  try {
                    const shippingCost = rates.find((r) => r.code === selectedCourier)?.cost_idr ?? 18000;
                    for (let idx = 0; idx < cart.items.length; idx++) {
                      const item = cart.items[idx];
                      const order = await api.createOrder(token, item.product_id, item.quantity);
                      const appliedDiscount = idx === 0 ? discountIdr : 0;
                      await api.createPayment(token, {
                        order_id: order.id,
                        method: selectedPayment,
                        amount_idr: Math.max(0, order.total_price_idr + shippingCost - appliedDiscount),
                      });
                    }
                    await api.clearCart(token);
                    setAppliedVoucher("");
                    setCartOpen(false);
                    await refreshAll(token);
                    navigate("/orders");
                    notify("ok", "Checkout berhasil. Selesaikan pembayaran di halaman Daftar Transaksi.");
                  } catch (err) {
                    notify("err", (err as Error).message);
                  } finally {
                    setCheckoutBusy(false);
                  }
                }}
              />
            </div>
          )
        }
      />
    </Routes>
  );
}
