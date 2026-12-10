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
import { AdminDashboard, type AuditEntry } from "./features/admin/AdminDashboard";

const SESSION_KEY = "nusamart_session_v1";

export function App() {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string>("");
  const [search, setSearch] = useState("");
  const [cartOpen, setCartOpen] = useState(false);

  const [products, setProducts] = useState<Product[]>([]);
  const [rates, setRates] = useState<ShippingRate[]>([]);
  const [cart, setCart] = useState<Cart | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditEntry[]>([]);

  const [selectedCourier, setSelectedCourier] = useState("JNE_REG");
  const [selectedPayment, setSelectedPayment] = useState("VA_BCA");
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const notify = (type: "ok" | "err", text: string) => {
    setToast({ type, text });
    window.setTimeout(() => setToast(null), 4000);
  };

  const refreshAll = async (jwt: string) => {
    try {
      const [prods, shippingRates, c, o, p, s] = await Promise.all([
        api.listProducts(),
        api.listShippingRates(),
        api.getCart(jwt),
        api.listOrders(jwt),
        api.listPayments(jwt),
        api.listShipments(),
      ]);
      setProducts(prods);
      setRates(shippingRates);
      setCart(c);
      setOrders(o);
      setPayments(p);
      setShipments(s);
    } catch (err) {
      notify("err", (err as Error).message);
    }
  };

  useEffect(() => {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return;
    try {
      const saved = JSON.parse(raw) as { user: User; token: string };
      setUser(saved.user);
      setToken(saved.token);
      void refreshAll(saved.token);
    } catch {
      localStorage.removeItem(SESSION_KEY);
    }
  }, []);

  const persistSession = (u: User, jwt: string) => {
    setUser(u);
    setToken(jwt);
    localStorage.setItem(SESSION_KEY, JSON.stringify({ user: u, token: jwt }));
    void refreshAll(jwt);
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
            <div className="min-h-screen bg-zinc-50 text-zinc-950">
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
                <div className="fixed bottom-4 right-4 z-50 max-w-sm">
                  <div
                    className={`rounded-lg border px-4 py-3 text-xs font-medium shadow-md ${
                      toast.type === "ok"
                        ? "border-zinc-200 bg-zinc-900 text-white"
                        : "border-red-200 bg-red-50 text-red-800"
                    }`}
                  >
                    {toast.text}
                  </div>
                </div>
              )}

              <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
                <Routes>
                  <Route
                    path="/"
                    element={
                      <CatalogView
                        products={products}
                        search={search}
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
                        onConfirmPayment={async (payId) => {
                          try {
                            await api.confirmPayment(token, payId);
                            await refreshAll(token);
                            notify("ok", "Pembayaran berhasil. Dana ditahan di Escrow & pesanan diproses.");
                          } catch (err) {
                            notify("err", (err as Error).message);
                          }
                        }}
                        onDispatchShipment={async (orderId) => {
                          try {
                            const ship = await api.requestPickup(token, orderId, selectedCourier);
                            await refreshAll(token);
                            notify("ok", `Pickup kurir berhasil (${ship.courier}). Resi: ${ship.awb_number}`);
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
                      user!.role === "MITRA" ? (
                        <MitraView
                          onCreateProduct={async (payload) => {
                            try {
                              await api.createProduct(token, payload);
                              await refreshAll(token);
                              navigate("/");
                              notify("ok", "Produk berhasil dipublikasikan.");
                            } catch (err) {
                              notify("err", (err as Error).message);
                            }
                          }}
                        />
                      ) : (
                        <OpenShopView
                          onUpgrade={async (shopName, shopCity) => {
                            try {
                              const res = await api.upgradeToMitra(token, {
                                shop_name: shopName,
                                shop_city: shopCity,
                              });
                              persistSession(res.user, res.access_token);
                              notify("ok", `Toko "${shopName}" aktif! Akun Anda kini berstatus MITRA.`);
                            } catch (err) {
                              notify("err", (err as Error).message);
                            }
                          }}
                        />
                      )
                    }
                  />
                  <Route
                    path="/admin"
                    element={
                      <AdminDashboard
                        user={user!}
                        products={products}
                        orders={orders}
                        payments={payments}
                        auditLogs={auditLogs}
                        onModerate={async (productId, status) => {
                          try {
                            await api.moderateProduct(token, productId, status, "Policy compliance review");
                            setAuditLogs((prev) => [
                              {
                                id: `${Date.now()}`,
                                adminId: user!.id,
                                action: `MODERATE_${status}`,
                                target: productId,
                                timestamp: new Date().toLocaleTimeString("id-ID"),
                              },
                              ...prev,
                            ]);
                            await refreshAll(token);
                            notify("ok", `Produk ${productId} diubah ke ${status} (Audit log tercatat).`);
                          } catch (err) {
                            notify("err", (err as Error).message);
                          }
                        }}
                      />
                    }
                  />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </main>

              <CartDrawer
                open={cartOpen}
                cart={cart}
                rates={rates}
                selectedCourier={selectedCourier}
                selectedPayment={selectedPayment}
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
