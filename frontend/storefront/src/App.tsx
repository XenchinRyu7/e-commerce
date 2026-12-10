import { useEffect, useState } from "react";
import type { Order, Product, User } from "./domain/types";
import { api } from "./services/api";
import { Button, Card } from "./components/ui/EtherealPrimitives";

export function App() {
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string>("");
  const [statusMsg, setStatusMsg] = useState<string>("");

  const loadProducts = async () => {
    try {
      setProducts(await api.listProducts());
    } catch (err) {
      setStatusMsg((err as Error).message);
    }
  };

  useEffect(() => {
    void loadProducts();
  }, []);

  const handleDemoLogin = async () => {
    try {
      const res = await api.login("buyer@demo.local", "password123");
      setUser(res.user);
      setToken(res.access_token);
      setOrders(await api.listOrders(res.access_token));
      setStatusMsg(`Logged in as ${res.user.name} (${res.user.role})`);
    } catch (err) {
      setStatusMsg((err as Error).message);
    }
  };

  const handleCheckout = async (productId: string) => {
    if (!token) {
      setStatusMsg("Please login first before placing an order.");
      return;
    }
    try {
      const created = await api.createOrder(token, productId, 1);
      setOrders((prev) => [created, ...prev]);
      await loadProducts();
      setStatusMsg(`Order ${created.id} created (${created.status})`);
    } catch (err) {
      setStatusMsg((err as Error).message);
    }
  };

  return (
    <div style={{ maxWidth: 960, margin: "0 auto", padding: 24, fontFamily: "system-ui, sans-serif" }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <div>
          <h1 style={{ margin: 0 }}>Ethereal Commerce</h1>
          <p style={{ margin: 0, color: "#64748b" }}>Connected via Public API Gateway → Go Microservices</p>
        </div>
        {user ? (
          <span>
            Signed in: <strong>{user.name}</strong> ({user.role})
          </span>
        ) : (
          <Button onClick={handleDemoLogin}>Demo Login (Buyer)</Button>
        )}
      </header>

      {statusMsg && (
        <div style={{ padding: 12, marginBottom: 16, background: "#f1f5f9", borderRadius: 8 }}>{statusMsg}</div>
      )}

      <h2>Catalog</h2>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 16 }}>
        {products.map((p) => (
          <Card key={p.id}>
            <div style={{ fontSize: 12, color: "#64748b" }}>{p.category}</div>
            <h3 style={{ margin: "4px 0" }}>{p.name}</h3>
            <p style={{ fontSize: 14, color: "#475569" }}>{p.description}</p>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 12 }}>
              <div>
                <strong>Rp {p.price_idr.toLocaleString("id-ID")}</strong>
                <div style={{ fontSize: 12, color: "#64748b" }}>Stock: {p.stock}</div>
              </div>
              <Button disabled={p.stock <= 0} onClick={() => handleCheckout(p.id)}>
                Buy 1
              </Button>
            </div>
          </Card>
        ))}
      </div>

      {orders.length > 0 && (
        <section style={{ marginTop: 32 }}>
          <h2>My Orders</h2>
          <div style={{ display: "grid", gap: 12 }}>
            {orders.map((o) => (
              <Card key={o.id}>
                <strong>{o.id}</strong> — {o.product_name} × {o.quantity} | Rp{" "}
                {o.total_price_idr.toLocaleString("id-ID")} | <em>{o.status}</em>
              </Card>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
