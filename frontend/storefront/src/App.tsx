import { useEffect, useMemo, useState } from "react";
import { Navigate, NavLink, Route, Routes, useNavigate } from "react-router-dom";
import { Heart, Home, ReceiptText, ShoppingCart, User as UserIcon } from "lucide-react";
import type { Cart, Order, Payment, Product, Shipment, ShippingRate, ShopMember, User } from "./domain/types";
import { api } from "./services/api";
import { LoginPage } from "./pages/LoginPage";
import { RegisterPage } from "./pages/RegisterPage";
import { Navbar } from "./components/layout/Navbar";
import { CatalogView } from "./features/catalog/CatalogView";
import { ProductDetailPage } from "./features/catalog/ProductDetailPage";
import { WishlistPage } from "./features/wishlist/WishlistPage";
import { CartDrawer } from "./features/cart/CartDrawer";
import { OrdersView } from "./features/orders/OrdersView";
import { ProfileView } from "./features/profile/ProfileView";
import { SellerCenterView } from "./features/mitra/SellerCenterView";
import { OpenShopView } from "./features/mitra/OpenShopView";
import {
  defaultBuyerProfile,
  getPrimaryCity,
  getProfileCompleteness,
  loadBuyerProfile,
  saveBuyerProfile,
  saveShopMeta,
  type BuyerProfileData,
} from "./utils/buyerProfile";

const SESSION_KEY = "nusamart_session_v1";
const WISHLIST_KEY = "nusamart_wishlist_v1";
const VOUCHERS_KEY = "nusamart_vouchers_v1";

function readSavedSession(): { user: User; token: string } | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw) as { user?: User; token?: string };
    return saved.user && saved.token ? { user: saved.user, token: saved.token } : null;
  } catch {
    localStorage.removeItem(SESSION_KEY);
    return null;
  }
}

export function App() {
  const navigate = useNavigate();
  const initialSession = useMemo(() => readSavedSession(), []);
  const [user, setUser] = useState<User | null>(initialSession?.user ?? null);
  const [token, setToken] = useState(initialSession?.token ?? "");
  const [buyerProfile, setBuyerProfile] = useState<BuyerProfileData | null>(() =>
    initialSession?.user ? loadBuyerProfile(initialSession.user) : null
  );
  const [search, setSearch] = useState("");
  const [cartOpen, setCartOpen] = useState(false);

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
        notify("ok", `Voucher ${code} sudah diklaim.`);
        return prev;
      }
      const next = [...prev, code];
      localStorage.setItem(VOUCHERS_KEY, JSON.stringify(next));
      setAppliedVoucher(code);
      notify("ok", `Voucher ${code} berhasil diklaim.`);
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
      notify("ok", `Ditambahkan ke keranjang: ${p.name} (×${quantity})`);
    } catch (err) {
      notify("err", (err as Error).message);
    }
  };

  const handleBuyNow = async (p: Product, quantity = 1) => {
    try {
      const updated = await api.addToCart(token, {
        product_id: p.id,
        product_name: p.name,
        price_idr: p.price_idr,
        quantity,
      });
      setCart(updated);
      setCartOpen(true);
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
    if (initialSession) {
      void refreshAll(initialSession.token, initialSession.user);
    }
  }, [initialSession]);

  const persistSession = (u: User, jwt: string) => {
    setUser(u);
    setToken(jwt);
    setBuyerProfile(loadBuyerProfile(u));
    localStorage.setItem(SESSION_KEY, JSON.stringify({ user: u, token: jwt }));
    void refreshAll(jwt, u);
  };

  const handleSaveProfile = (next: BuyerProfileData, message?: string) => {
    if (!user) return;
    setBuyerProfile(next);
    saveBuyerProfile(user.id, next);
    if (message) notify("ok", message);
  };

  const handleLogout = () => {
    localStorage.removeItem(SESSION_KEY);
    setUser(null);
    setToken("");
    setBuyerProfile(null);
    navigate("/login");
  };

  const isAuthed = Boolean(user && token);
  const activeProfile = useMemo(
    () => (user ? buyerProfile ?? defaultBuyerProfile(user) : null),
    [user, buyerProfile]
  );
  const primaryCity = activeProfile ? getPrimaryCity(activeProfile) : "";
  const completeness = activeProfile ? getProfileCompleteness(activeProfile) : { done: 0, total: 0, missing: [] };

  const renderToast = () =>
    toast ? (
      <div role="status" aria-live="polite" className="fixed bottom-16 right-4 z-50 max-w-sm md:bottom-5">
        <div
          className={`flex items-center gap-2 rounded-lg border px-4 py-2.5 text-xs font-semibold shadow-lg ${
            toast.type === "ok"
              ? "border-emerald-300 bg-[#111827] text-white"
              : "border-red-300 bg-red-600 text-white"
          }`}
        >
          <span
            className={`h-1.5 w-1.5 shrink-0 rounded-full ${toast.type === "ok" ? "bg-[#00AA5B]" : "bg-white"}`}
          />
          <span>{toast.text}</span>
        </div>
      </div>
    ) : null;

  const renderSellerCenter = () =>
    user!.role === "SELLER" ? (
      <>
        {renderToast()}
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
              notify("ok", `Peran anggota diperbarui.`);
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
        element={
          isAuthed ? (
            <Navigate to={user!.role === "SELLER" ? "/seller" : "/"} replace />
          ) : (
            <LoginPage onSuccess={persistSession} />
          )
        }
      />
      <Route
        path="/register"
        element={isAuthed ? <Navigate to="/" replace /> : <RegisterPage onSuccess={persistSession} />}
      />

      {/* Dedicated Full-Bleed Seller Center routes */}
      <Route path="/seller" element={!isAuthed ? <Navigate to="/login" replace /> : renderSellerCenter()} />
      <Route path="/mitra" element={!isAuthed ? <Navigate to="/login" replace /> : renderSellerCenter()} />

      {/* Buyer Storefront Routes (separated cleanly without tab bar) */}
      <Route
        path="/*"
        element={
          !isAuthed ? (
            <Navigate to="/login" replace />
          ) : (
            <div className="min-h-screen bg-[#F9FAFB] text-[#111827]">
              <Navbar
                user={user!}
                displayName={activeProfile?.fullName || user!.name}
                primaryCity={primaryCity}
                search={search}
                cartCount={cart.total_items}
                orders={orders}
                wishlistCount={wishlist.length}
                profileIncompleteCount={completeness.missing.length}
                onSearchChange={setSearch}
                onOpenCart={() => setCartOpen(true)}
                onLogout={handleLogout}
              />

              {renderToast()}

              <main className="mx-auto max-w-6xl px-4 py-5 pb-20 sm:px-6 sm:py-6 md:pb-10">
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
                        onRetry={() => void refreshAll(token)}
                        onAddToCart={(p) => void handleAddToCart(p, 1)}
                      />
                    }
                  />
                  <Route
                    path="/product/:productId"
                    element={
                      <ProductDetailPage
                        products={products}
                        rates={rates}
                        primaryCity={primaryCity}
                        wishlist={wishlist}
                        loading={loading}
                        onToggleWishlist={toggleWishlist}
                        onAddToCart={handleAddToCart}
                        onBuyNow={handleBuyNow}
                        onShareCopied={() => notify("ok", "Tautan produk disalin.")}
                      />
                    }
                  />
                  <Route
                    path="/wishlist"
                    element={
                      <WishlistPage
                        products={products}
                        wishlist={wishlist}
                        onToggleWishlist={toggleWishlist}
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
                        profile={activeProfile!}
                        onSaveProfile={handleSaveProfile}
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
                          defaultPhone={activeProfile?.phone}
                          onUpgrade={async (meta) => {
                            try {
                              const res = await api.openShop(token, {
                                shop_name: meta.shopName,
                                shop_city: meta.city,
                              });
                              if (res.user.active_shop_id) {
                                saveShopMeta(res.user.active_shop_id, meta);
                              }
                              persistSession(res.user, res.access_token);
                              navigate("/seller", { replace: true });
                              notify("ok", `Toko "${meta.shopName}" aktif. Selamat datang di Seller Center.`);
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

              {/* Mobile Bottom Navigation Bar */}
              <nav
                aria-label="Navigasi seluler"
                className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-[#E5E7EB] bg-white md:hidden"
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
                  to="/wishlist"
                  className={({ isActive }) =>
                    `flex flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-semibold ${
                      isActive ? "text-[#008A48]" : "text-[#6B7280]"
                    }`
                  }
                >
                  <Heart className="h-4 w-4" />
                  <span>Favorit</span>
                </NavLink>
                <NavLink
                  to="/orders"
                  className={({ isActive }) =>
                    `flex flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-semibold ${
                      isActive ? "text-[#008A48]" : "text-[#6B7280]"
                    }`
                  }
                >
                  <ReceiptText className="h-4 w-4" />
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
