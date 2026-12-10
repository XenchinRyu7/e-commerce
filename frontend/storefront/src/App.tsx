import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  CreditCard,
  Package,
  Plus,
  Search,
  ShieldAlert,
  ShoppingBag,
  Store,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import type { Cart, Order, Payment, Product, Shipment, ShippingRate, User } from "./domain/types";
import { api } from "./services/api";
import { Badge, Button, Card, Input } from "./components/ui/primitives";

type Tab = "catalog" | "orders" | "seller" | "admin";

const formatIDR = (n: number) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n);

const orderBadgeVariant = (status: Order["status"]) => {
  switch (status) {
    case "COMPLETED":
    case "DELIVERED":
      return "success" as const;
    case "SHIPPED":
    case "PROCESSING":
      return "default" as const;
    case "PENDING_PAYMENT":
      return "warning" as const;
    default:
      return "destructive" as const;
  }
};

export function App() {
  const [activeTab, setActiveTab] = useState<Tab>("catalog");
  const [products, setProducts] = useState<Product[]>([]);
  const [rates, setRates] = useState<ShippingRate[]>([]);
  const [cart, setCart] = useState<Cart | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [shipments, setShipments] = useState<Shipment[]>([]);

  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string>("");
  const [cartOpen, setCartOpen] = useState(false);

  // Filters & Checkout state
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedCourier, setSelectedCourier] = useState("JNE_REG");
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState("VA_BCA");

  // Seller form
  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] = useState("Electronics");
  const [newDesc, setNewDesc] = useState("");
  const [newPrice, setNewPrice] = useState("250000");
  const [newStock, setNewStock] = useState("15");

  // Feedback toast
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const notify = (type: "ok" | "err", text: string) => {
    setToast({ type, text });
    window.setTimeout(() => setToast(null), 4500);
  };

  const refreshPublic = async () => {
    try {
      const [prods, shippingRates, ships] = await Promise.all([
        api.listProducts(),
        api.listShippingRates(),
        api.listShipments(),
      ]);
      setProducts(prods);
      setRates(shippingRates);
      setShipments(ships);
    } catch (err) {
      notify("err", (err as Error).message);
    }
  };

  const refreshAuthed = async (jwt: string) => {
    try {
      const [c, o, p, s] = await Promise.all([
        api.getCart(jwt),
        api.listOrders(jwt),
        api.listPayments(jwt),
        api.listShipments(),
      ]);
      setCart(c);
      setOrders(o);
      setPayments(p);
      setShipments(s);
    } catch (err) {
      notify("err", (err as Error).message);
    }
  };

  useEffect(() => {
    void refreshPublic();
  }, []);

  const handleQuickLogin = async (email: string) => {
    try {
      const res = await api.login(email, "password123");
      setUser(res.user);
      setToken(res.access_token);
      await refreshAuthed(res.access_token);
      notify("ok", `Signed in as ${res.user.name} (${res.user.role})`);
    } catch (err) {
      notify("err", (err as Error).message);
    }
  };

  const handleAddToCart = async (p: Product) => {
    if (!token) {
      notify("err", "Sign in as Buyer first (top right) to use cart & checkout.");
      return;
    }
    try {
      const updated = await api.addToCart(token, {
        product_id: p.id,
        product_name: p.name,
        price_idr: p.price_idr,
        quantity: 1,
      });
      setCart(updated);
      notify("ok", `Added "${p.name}" to cart.`);
    } catch (err) {
      notify("err", (err as Error).message);
    }
  };

  const handleRemoveCartItem = async (productId: string) => {
    if (!token) return;
    try {
      setCart(await api.removeFromCart(token, productId));
    } catch (err) {
      notify("err", (err as Error).message);
    }
  };

  const handleCheckoutCart = async () => {
    if (!token || !cart || cart.items.length === 0) return;
    const rate = rates.find((r) => r.code === selectedCourier);
    const shippingCost = rate?.cost_idr ?? 18000;

    try {
      for (const item of cart.items) {
        const order = await api.createOrder(token, item.product_id, item.quantity);
        await api.createPayment(token, {
          order_id: order.id,
          method: selectedPaymentMethod,
          amount_idr: order.total_price_idr + shippingCost,
        });
      }
      await api.clearCart(token);
      await Promise.all([refreshPublic(), refreshAuthed(token)]);
      setCartOpen(false);
      setActiveTab("orders");
      notify("ok", "Checkout complete. Order & payment invoice created.");
    } catch (err) {
      notify("err", (err as Error).message);
    }
  };

  const handleConfirmPayment = async (paymentId: string) => {
    if (!token) return;
    try {
      await api.confirmPayment(token, paymentId);
      await refreshAuthed(token);
      notify("ok", "Payment settled. Funds held in escrow & order moved to PROCESSING.");
    } catch (err) {
      notify("err", (err as Error).message);
    }
  };

  const handleDispatchShipment = async (orderId: string) => {
    if (!token) return;
    try {
      const ship = await api.requestPickup(token, orderId, selectedCourier);
      await refreshAuthed(token);
      notify("ok", `Pickup requested (${ship.courier}). AWB: ${ship.awb_number}`);
    } catch (err) {
      notify("err", (err as Error).message);
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      notify("err", "Sign in as Seller first to publish products.");
      return;
    }
    try {
      await api.createProduct(token, {
        name: newName,
        category: newCategory,
        description: newDesc,
        price_idr: Number(newPrice),
        stock: Number(newStock),
      });
      setNewName("");
      setNewDesc("");
      await refreshPublic();
      setActiveTab("catalog");
      notify("ok", "Product published to catalog-service.");
    } catch (err) {
      notify("err", (err as Error).message);
    }
  };

  const handleModerate = async (productId: string, status: "ACTIVE" | "BLOCKED") => {
    if (!token) {
      notify("err", "Sign in first to test Internal Admin Gateway RBAC.");
      return;
    }
    try {
      await api.moderateProduct(token, productId, status, "Policy compliance review");
      await refreshPublic();
      notify("ok", `Product ${productId} marked as ${status} (Audit log recorded).`);
    } catch (err) {
      notify("err", (err as Error).message);
    }
  };

  const categories = useMemo(() => {
    const set = new Set(products.map((p) => p.category));
    return ["All", ...Array.from(set)];
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchCat = selectedCategory === "All" || p.category === selectedCategory;
      const matchQuery =
        !search.trim() ||
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        p.category.toLowerCase().includes(search.toLowerCase());
      return matchCat && matchQuery;
    });
  }, [products, selectedCategory, search]);

  const selectedRate = rates.find((r) => r.code === selectedCourier);

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-950">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-zinc-900 text-white">
              <Store className="h-4 w-4" />
            </div>
            <div className="leading-tight">
              <div className="text-sm font-semibold tracking-tight">NusaMart</div>
              <div className="text-[11px] text-zinc-500">Microservices Reference</div>
            </div>
          </div>

          <div className="relative hidden max-w-sm flex-1 md:block">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-zinc-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search catalog..."
              className="pl-8 bg-zinc-50 border-zinc-200"
            />
          </div>

          <div className="flex items-center gap-2">
            {user ? (
              <div className="flex items-center gap-2 rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-xs">
                <span className="font-medium text-zinc-900">{user.name}</span>
                <Badge variant="outline">{user.role}</Badge>
                <button
                  onClick={() => {
                    setUser(null);
                    setToken("");
                    setCart(null);
                    setOrders([]);
                    setPayments([]);
                  }}
                  className="ml-1 text-zinc-400 hover:text-zinc-700 cursor-pointer"
                  title="Sign out"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1.5">
                <Button size="sm" variant="default" onClick={() => handleQuickLogin("buyer@demo.local")}>
                  Buyer
                </Button>
                <Button size="sm" variant="outline" onClick={() => handleQuickLogin("seller@demo.local")}>
                  Seller
                </Button>
                <Button size="sm" variant="outline" onClick={() => handleQuickLogin("admin@demo.local")}>
                  Admin
                </Button>
              </div>
            )}

            <Button variant="outline" size="sm" onClick={() => setCartOpen(true)} className="relative">
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden sm:inline">Cart</span>
              {cart && cart.total_items > 0 && (
                <span className="ml-0.5 rounded-full bg-zinc-900 px-1.5 py-0.2 text-[10px] font-semibold text-white">
                  {cart.total_items}
                </span>
              )}
            </Button>
          </div>
        </div>

        {/* Sub-Navigation Tabs */}
        <div className="mx-auto flex max-w-6xl items-center gap-6 px-4 sm:px-6 text-sm">
          {(
            [
              { id: "catalog", label: "Storefront", icon: Store },
              { id: "orders", label: `Orders (${orders.length})`, icon: Package },
              { id: "seller", label: "Seller Studio", icon: Plus },
              { id: "admin", label: "Back-Office", icon: ShieldAlert },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`flex items-center gap-1.5 border-b-2 py-2.5 text-xs font-medium transition-colors cursor-pointer ${
                activeTab === id
                  ? "border-zinc-900 text-zinc-950"
                  : "border-transparent text-zinc-500 hover:text-zinc-900"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>
      </header>

      {/* Toast Notification */}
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

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {activeTab === "catalog" && (
          <section className="space-y-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h1 className="text-xl font-semibold tracking-tight">Catalog</h1>
                <p className="text-sm text-zinc-500">
                  Served via <code className="rounded bg-zinc-100 px-1 py-0.5 text-xs">public-api-gateway</code> →{" "}
                  <code className="rounded bg-zinc-100 px-1 py-0.5 text-xs">product-catalog-service</code>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      selectedCategory === cat
                        ? "bg-zinc-900 text-white"
                        : "border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-100"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredProducts.map((p) => (
                <Card key={p.id} className="flex flex-col justify-between p-5 transition-colors hover:border-zinc-300">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                        {p.category}
                      </span>
                      <Badge variant={p.stock > 5 ? "success" : "warning"}>Stock: {p.stock}</Badge>
                    </div>
                    <h3 className="mt-2 text-base font-semibold tracking-tight text-zinc-900">{p.name}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-zinc-500">{p.description}</p>
                  </div>

                  <div className="mt-6 flex items-end justify-between border-t border-zinc-100 pt-4">
                    <div>
                      <div className="text-[11px] text-zinc-400">Price</div>
                      <div className="text-base font-semibold tabular-nums text-zinc-950">
                        {formatIDR(p.price_idr)}
                      </div>
                    </div>
                    <Button size="sm" disabled={p.stock <= 0} onClick={() => handleAddToCart(p)}>
                      <Plus className="h-3.5 w-3.5" />
                      Add to cart
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          </section>
        )}

        {activeTab === "orders" && (
          <section className="space-y-6">
            <div>
              <h1 className="text-xl font-semibold tracking-tight">Orders, Escrow & Shipping</h1>
              <p className="text-sm text-zinc-500">
                Live state machine across <code className="rounded bg-zinc-100 px-1 py-0.5 text-xs">order-service</code>,{" "}
                <code className="rounded bg-zinc-100 px-1 py-0.5 text-xs">payment-service</code>, and{" "}
                <code className="rounded bg-zinc-100 px-1 py-0.5 text-xs">shipping-service</code>.
              </p>
            </div>

            {!user ? (
              <Card className="p-8 text-center">
                <p className="text-sm text-zinc-500">Sign in as Buyer to view your orders, settle VA/QRIS, and track AWB.</p>
                <Button className="mt-4" size="sm" onClick={() => handleQuickLogin("buyer@demo.local")}>
                  Sign in as Demo Buyer
                </Button>
              </Card>
            ) : orders.length === 0 ? (
              <Card className="p-8 text-center">
                <p className="text-sm text-zinc-500">No orders yet. Add a product to your cart and checkout.</p>
              </Card>
            ) : (
              <div className="space-y-3">
                {orders.map((o) => {
                  const pay = payments.find((p) => p.order_id === o.id);
                  const ship = shipments.find((s) => s.order_id === o.id);
                  return (
                    <Card key={o.id} className="p-5">
                      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-semibold text-zinc-900">{o.id}</span>
                            <Badge variant={orderBadgeVariant(o.status)}>{o.status}</Badge>
                            {pay?.escrow_status === "HELD_IN_ESCROW" && (
                              <Badge variant="success">ESCROW HELD</Badge>
                            )}
                          </div>
                          <div className="text-sm font-medium text-zinc-900">
                            {o.product_name} <span className="text-zinc-400">× {o.quantity}</span>
                          </div>
                          <div className="text-xs text-zinc-500 tabular-nums">
                            Total: <strong className="text-zinc-900">{formatIDR(pay?.amount_idr ?? o.total_price_idr)}</strong>
                            {pay && (
                              <span className="ml-3">
                                {pay.method}: <code className="font-mono text-zinc-700">{pay.virtual_number}</code>
                              </span>
                            )}
                          </div>
                          {ship && (
                            <div className="mt-1 flex items-center gap-2 text-xs text-emerald-700">
                              <Truck className="h-3.5 w-3.5" />
                              <span>
                                {ship.courier} — AWB <strong className="font-mono">{ship.awb_number}</strong> ({ship.status})
                              </span>
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          {o.status === "PENDING_PAYMENT" && pay && (
                            <Button size="sm" onClick={() => handleConfirmPayment(pay.id)}>
                              <CreditCard className="h-3.5 w-3.5" />
                              Simulate Pay ({pay.method})
                            </Button>
                          )}
                          {o.status === "PROCESSING" && !ship && (
                            <Button size="sm" variant="outline" onClick={() => handleDispatchShipment(o.id)}>
                              <Truck className="h-3.5 w-3.5" />
                              Request Courier Pickup
                            </Button>
                          )}
                          {o.status === "SHIPPED" && (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-zinc-500">
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                              In transit
                            </span>
                          )}
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {activeTab === "seller" && (
          <section className="max-w-lg space-y-6">
            <div>
              <h1 className="text-xl font-semibold tracking-tight">Seller Studio</h1>
              <p className="text-sm text-zinc-500">
                Publish a new SKU directly to <code className="rounded bg-zinc-100 px-1 py-0.5 text-xs">product-catalog-service</code>.
              </p>
            </div>
            <Card className="p-6">
              <form onSubmit={handleCreateProduct} className="space-y-4">
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-700">Product Name</label>
                  <Input
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g. Monitor Light Bar Pro"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-zinc-700">Category</label>
                    <Input value={newCategory} onChange={(e) => setNewCategory(e.target.value)} required />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-zinc-700">Stock</label>
                    <Input type="number" min="1" value={newStock} onChange={(e) => setNewStock(e.target.value)} required />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-700">Price (IDR)</label>
                  <Input type="number" min="1000" value={newPrice} onChange={(e) => setNewPrice(e.target.value)} required />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-700">Description</label>
                  <Input
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                    placeholder="Short product specification..."
                  />
                </div>
                <Button type="submit" className="w-full">
                  Publish Product
                </Button>
              </form>
            </Card>
          </section>
        )}

        {activeTab === "admin" && (
          <section className="space-y-6">
            <div>
              <h1 className="text-xl font-semibold tracking-tight">Internal Back-Office (Trust & Safety)</h1>
              <p className="text-sm text-zinc-500">
                Routed through <code className="rounded bg-zinc-100 px-1 py-0.5 text-xs">internal-admin-gateway (:8090)</code>.
                Requires <code className="rounded bg-zinc-100 px-1 py-0.5 text-xs">SUPER_ADMIN</code> /{" "}
                <code className="rounded bg-zinc-100 px-1 py-0.5 text-xs">MODERATOR</code> role and logs{" "}
                <code className="rounded bg-zinc-100 px-1 py-0.5 text-xs">X-Admin-ID</code>.
              </p>
            </div>

            <div className="space-y-2.5">
              {products.map((p) => (
                <Card key={p.id} className="flex items-center justify-between p-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-zinc-500">{p.id}</span>
                      <span className="text-sm font-medium text-zinc-900">{p.name}</span>
                      <Badge variant={p.status === "ACTIVE" ? "success" : "destructive"}>{p.status}</Badge>
                    </div>
                    <div className="text-xs text-zinc-500">
                      Merchant: {p.merchant_id} · {formatIDR(p.price_idr)} · Stock: {p.stock}
                    </div>
                  </div>
                  <Button size="sm" variant="destructive" onClick={() => handleModerate(p.id, "BLOCKED")}>
                    Block Listing
                  </Button>
                </Card>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* Cart Slide-over Drawer */}
      {cartOpen && (
        <div className="fixed inset-0 z-40 flex justify-end bg-zinc-950/30 backdrop-blur-[1px]">
          <div className="flex h-full w-full max-w-md flex-col bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-4">
              <h2 className="text-sm font-semibold">Shopping Cart</h2>
              <button onClick={() => setCartOpen(false)} className="text-zinc-400 hover:text-zinc-700 cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {!cart || cart.items.length === 0 ? (
                <p className="py-12 text-center text-sm text-zinc-400">Your cart is empty.</p>
              ) : (
                <>
                  <div className="space-y-3">
                    {cart.items.map((item) => (
                      <div
                        key={item.product_id}
                        className="flex items-center justify-between rounded-md border border-zinc-200 p-3"
                      >
                        <div>
                          <div className="text-sm font-medium text-zinc-900">{item.product_name}</div>
                          <div className="text-xs text-zinc-500 tabular-nums">
                            {formatIDR(item.price_idr)} × {item.quantity}
                          </div>
                        </div>
                        <button
                          onClick={() => handleRemoveCartItem(item.product_id)}
                          className="text-zinc-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Shipping Courier Picker */}
                  <div className="space-y-2 border-t border-zinc-100 pt-4">
                    <label className="text-xs font-medium text-zinc-700">Courier (shipping-service)</label>
                    <div className="space-y-1.5">
                      {rates.map((r) => (
                        <label
                          key={r.code}
                          className={`flex items-center justify-between rounded-md border px-3 py-2 text-xs cursor-pointer ${
                            selectedCourier === r.code ? "border-zinc-900 bg-zinc-50" : "border-zinc-200"
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            <input
                              type="radio"
                              name="courier"
                              checked={selectedCourier === r.code}
                              onChange={() => setSelectedCourier(r.code)}
                            />
                            <span className="font-medium text-zinc-900">
                              {r.courier} {r.service}
                            </span>
                            <span className="text-zinc-400">({r.eta_days})</span>
                          </span>
                          <span className="font-medium tabular-nums">{formatIDR(r.cost_idr)}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Payment Method Picker */}
                  <div className="space-y-2 border-t border-zinc-100 pt-4">
                    <label className="text-xs font-medium text-zinc-700">Payment Method (payment-service)</label>
                    <div className="grid grid-cols-3 gap-2">
                      {["VA_BCA", "VA_MANDIRI", "QRIS"].map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setSelectedPaymentMethod(m)}
                          className={`rounded-md border py-2 text-xs font-medium cursor-pointer ${
                            selectedPaymentMethod === m
                              ? "border-zinc-900 bg-zinc-900 text-white"
                              : "border-zinc-200 text-zinc-700 hover:bg-zinc-50"
                          }`}
                        >
                          {m.replace("_", " ")}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>

            {cart && cart.items.length > 0 && (
              <div className="border-t border-zinc-200 p-5 space-y-3 bg-zinc-50">
                <div className="space-y-1 text-xs">
                  <div className="flex justify-between text-zinc-500">
                    <span>Subtotal</span>
                    <span className="tabular-nums">{formatIDR(cart.total_idr)}</span>
                  </div>
                  <div className="flex justify-between text-zinc-500">
                    <span>Shipping ({selectedRate?.courier ?? "JNE"})</span>
                    <span className="tabular-nums">{formatIDR(selectedRate?.cost_idr ?? 18000)}</span>
                  </div>
                  <div className="flex justify-between pt-2 text-sm font-semibold text-zinc-950 border-t border-zinc-200">
                    <span>Total</span>
                    <span className="tabular-nums">{formatIDR(cart.total_idr + (selectedRate?.cost_idr ?? 18000))}</span>
                  </div>
                </div>
                <Button className="w-full" onClick={handleCheckoutCart}>
                  Checkout & Create Invoice
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
