import { useEffect, useState } from "react";
import { Navigate, Route, Routes, useNavigate } from "react-router-dom";
import type { Cart, Order, Payment, Product, Shipment, ShippingRate, User } from "./domain/types";
import { api } from "./services/api";
import { LoginPage } from "./pages/LoginPage";
import { RegisterPage } from "./pages/RegisterPage";
import { Navbar } from "./components/layout/Navbar";
import { CatalogView } from "./features/catalog/CatalogView";
import { CartDrawer } from "./features/cart/CartDrawer";
import { OrdersView } from "./features/orders/OrdersView";
import { MitraView } from "./features/mitra/MitraView";
import { OpenShopView } from "./features/mitra/OpenShopView";

const SESSION_KEY = "nusamart_public_session_v1";

export function App() {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string>("");
  const [search, setSearch] = useState("");
  const [cartOpen, setCartOpen] = useState(false);

  const [products, setProducts] = useState<Product[]>([]);
  const [mitraProducts, setMitraProducts] = useState<Product[]>([]);
  const [mitraOrders, setMitraOrders] = useState<Order[]>([]);
  const [rates, setRates] = useState<ShippingRate[]>([]);
  const [cart, setCart] = useState<Cart | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [shipments, setShipments] = useState<Shipment[]>([]);

  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [checkingOut, setCheckingOut] = useState(false);

  const [selectedCourier, setSelectedCourier] = useState("JNE_REG");
  const [selectedPayment, setSelectedPayment] = useState("VA_BCA");
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const notify = (type: "ok" | "err", text: string) => {
    setToast({ type, text });
    window.setTimeout(() => setToast(null), 4000);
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
        const [mp, mo] = await Promise.all([
          canReadCatalog ? api.listSellerProducts(jwt) : Promise.resolve([]),
          canReadOrders ? api.listSellerOrders(jwt) : Promise.resolve([]),
        ]);
        setMitraProducts(mp);
        setMitraOrders(mo);
      } else {
        setMitraProducts([]);
        setMitraOrders([]);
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

  return (
    <Routes>
      <Route
        path="/login"
        element={isAuthed ? <Navigate to="/" replace /> : <LoginPage onSuccess={persistSession} />}
      />
      <Route
        path="/register"
        element={isAuthed ? <Navigate to="/" replace /> : <RegisterPage onSuccess={persistSession} />}
      />
      <Route
        path="/*"
        element={
          !isAuthed ? (
            <Navigate to="/login" replace />
          ) : (
            <div className="flex min-h-screen flex-col bg-stone-50 text-stone-950">
              <Navbar
                user={user!}
                search={search}
                cartCount={cart?.total_items ?? 0}
                orderCount={orders.length}
                onSearchChange={setSearch}
                onOpenCart={() => setCartOpen(true)}
                onLogout={handleLogout}
              />

              {toast && (
                <div role="status" aria-live="polite" className="fixed bottom-4 right-4 z-50 max-w-sm">
                  <div
                    className={`rounded-lg border px-4 py-3 text-xs font-semibold shadow-md ${
                      toast.type === "ok"
                        ? "border-stone-800 bg-stone-900 text-white"
                        : "border-red-300 bg-red-50 text-red-900"
                    }`}
                  >
                    {toast.text}
                  </div>
                </div>
              )}

              <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
                <Routes>
                  <Route
                    path="/"
                    element={
                      <CatalogView
                        products={products}
                        loading={loading}
                        error={loadError}
                        search={search}
                        onRetry={() => void refreshAll(token)}
                        onAddToCart={async (p) => {
                          try {
                            setCart(
                              await api.addToCart(token, {
                                product_id: p.id,
                                product_name: p.name,
                                price_idr: p.price_idr,
                                quantity: 1,
                              })
                            );
                            notify("ok", `Ditambahkan ke keranjang: ${p.name}`);
                          } catch (err) {
                            notify("err", (err as Error).message);
                          }
                        }}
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
                      />
                    }
                  />
                  <Route
                    path="/mitra"
                    element={
                      user!.role === "SELLER" ? (
                        <MitraView
                          shopName={user!.shop_name}
                          shopCity={user!.shop_city}
                          shopRole={user!.active_shop_role}
                          mitraProducts={mitraProducts}
                          mitraOrders={mitraOrders}
                          shipments={shipments}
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
                        />
                      ) : (
                        <OpenShopView
                          onUpgrade={async (shopName, shopCity) => {
                            try {
                              const res = await api.openShop(token, {
                                shop_name: shopName,
                                shop_city: shopCity,
                              });
                              persistSession(res.user, res.access_token);
                              notify("ok", `Toko "${shopName}" aktif. Akun Anda kini berstatus SELLER_OWNER.`);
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

              <footer className="border-t border-stone-200 bg-white py-4">
                <div className="mx-auto flex max-w-6xl items-center justify-between px-4 text-xs text-stone-600 sm:px-6">
                  <span>NusaMart Storefront (DMZ Zone)</span>
                  <span>Customer & Mitra Portal</span>
                </div>
              </footer>

              <CartDrawer
                open={cartOpen}
                cart={cart}
                rates={rates}
                selectedCourier={selectedCourier}
                selectedPayment={selectedPayment}
                submitting={checkingOut}
                onSelectCourier={setSelectedCourier}
                onSelectPayment={setSelectedPayment}
                onRemoveItem={async (pid) => {
                  try {
                    setCart(await api.removeFromCart(token, pid));
                  } catch (err) {
                    notify("err", (err as Error).message);
                  }
                }}
                onCheckout={async () => {
                  if (!cart || cart.items.length === 0) return;
                  const shippingCost = rates.find((r) => r.code === selectedCourier)?.cost_idr ?? 18000;
                  setCheckingOut(true);
                  try {
                    for (const item of cart.items) {
                      const order = await api.createOrder(token, item.product_id, item.quantity);
                      await api.createPayment(token, {
                        order_id: order.id,
                        method: selectedPayment,
                        amount_idr: order.total_price_idr + shippingCost,
                      });
                    }
                    await api.clearCart(token);
                    await refreshAll(token);
                    setCartOpen(false);
                    navigate("/orders");
                    notify("ok", "Checkout berhasil. Tagihan pembayaran siap dibayar.");
                  } catch (err) {
                    notify("err", (err as Error).message);
                  } finally {
                    setCheckingOut(false);
                  }
                }}
                onClose={() => setCartOpen(false)}
              />
            </div>
          )
        }
      />
    </Routes>
  );
}
