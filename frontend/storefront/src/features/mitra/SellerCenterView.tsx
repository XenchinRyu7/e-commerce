import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  BarChart3,
  Box,
  CheckCircle2,
  ClipboardList,
  Lock,
  LogOut,
  Menu,
  MessageSquare,
  Send,
  Settings,
  ShieldCheck,
  Store,
  Trash2,
  TrendingUp,
  UserPlus,
  Users,
  Wallet,
  X,
} from "lucide-react";
import type { Order, Product, Shipment, ShopMember, ShopRole, User } from "../../domain/types";
import { formatIDR } from "../../utils/format";
import { Badge, Button, Card, Input } from "../../components/ui/primitives";
import { MitraInventoryTab } from "./MitraInventoryTab";
import { MitraOrdersTab } from "./MitraOrdersTab";

interface SellerCenterViewProps {
  user: User;
  products: Product[];
  orders: Order[];
  shipments: Shipment[];
  members: ShopMember[];
  onCreateProduct: (payload: {
    name: string;
    category: string;
    description: string;
    price_idr: number;
    stock: number;
  }) => Promise<void>;
  onUpdateProduct: (id: string, payload: { price_idr: number; stock: number }) => Promise<void>;
  onDeleteProduct: (id: string) => Promise<void>;
  onDispatchOrder: (orderId: string) => Promise<void>;
  onMarkDelivered: (orderId: string) => Promise<void>;
  onAddMember: (email: string, role: ShopRole) => Promise<void>;
  onUpdateMemberRole: (memberId: string, role: ShopRole) => Promise<void>;
  onRemoveMember: (memberId: string) => Promise<void>;
  onWithdrawRequest: (amount: number, bank: string) => void;
  onLogout: () => void;
}

type SellerSection = "overview" | "products" | "orders" | "chat" | "finance" | "team" | "settings";

interface ChatThread {
  id: string;
  buyerName: string;
  productRef: string;
  unread: boolean;
  messages: Array<{ from: "buyer" | "seller"; text: string; time: string }>;
}

const INITIAL_CHATS: ChatThread[] = [
  {
    id: "cht_1",
    buyerName: "Budi Santoso",
    productRef: "Mechanical Keyboard 75% Aluminum",
    unread: true,
    messages: [
      { from: "buyer", text: "Halo min, switch keyboard ini hot-swappable 5-pin kan? Ready kirim hari ini?", time: "09:42" },
    ],
  },
  {
    id: "cht_2",
    buyerName: "Andi Wijaya",
    productRef: "USB-C GaN Charger 100W",
    unread: false,
    messages: [
      { from: "buyer", text: "Bisa buat charge MacBook Pro 14 inch sambil cas HP?", time: "Kemarin" },
      { from: "seller", text: "Bisa kak! Port USB-C1 support 65W + USB-C2 30W secara bersamaan.", time: "Kemarin" },
    ],
  },
];

export function SellerCenterView({
  user,
  products,
  orders,
  shipments,
  members,
  onCreateProduct,
  onUpdateProduct,
  onDeleteProduct,
  onDispatchOrder,
  onMarkDelivered,
  onAddMember,
  onUpdateMemberRole,
  onRemoveMember,
  onWithdrawRequest,
  onLogout,
}: SellerCenterViewProps) {
  const navigate = useNavigate();
  const perms = user.permissions ?? [];
  const hasPerm = (p: string) => perms.includes(p);

  const canCatalogRead = hasPerm("shop:catalog:read");
  const canCatalogWrite = hasPerm("shop:catalog:write");
  const canOrdersRead = hasPerm("shop:orders:read");
  const canOrdersWrite = hasPerm("shop:orders:write") || hasPerm("shop:shipping:write");
  const canChat = hasPerm("shop:chat:read") || hasPerm("shop:chat:write");
  const canWithdraw = hasPerm("shop:finance:withdraw");
  const canManageTeam = hasPerm("shop:members:manage");
  const canManageShop = hasPerm("shop:manage");

  const defaultSection: SellerSection =
    user.active_shop_role === "SELLER_CATALOG_ADMIN"
      ? "products"
      : user.active_shop_role === "SELLER_WAREHOUSE_ADMIN"
      ? "orders"
      : user.active_shop_role === "SELLER_CHAT_ADMIN"
      ? "chat"
      : "overview";

  const [section, setSection] = useState<SellerSection>(defaultSection);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Chat state
  const [threads, setThreads] = useState<ChatThread[]>(INITIAL_CHATS);
  const [activeThreadId, setActiveThreadId] = useState(INITIAL_CHATS[0].id);
  const [chatDraft, setChatDraft] = useState("");

  // Finance withdraw state
  const [withdrawAmount, setWithdrawAmount] = useState("1000000");
  const [withdrawBank, setWithdrawBank] = useState("BCA •••• 8821 (Nusantara Tech)");
  const [withdrawHistory, setWithdrawHistory] = useState([
    { id: "WD-2041", date: "08 Des 2026", bank: "BCA •••• 8821", amount: 3450000, status: "SELESAI" },
  ]);

  // Team invite state
  const [memberEmail, setMemberEmail] = useState("");
  const [memberRole, setMemberRole] = useState<ShopRole>("SELLER_CATALOG_ADMIN");
  const [addingMember, setAddingMember] = useState(false);

  const lowStockCount = products.filter((p) => p.stock <= 5).length;
  const needProcessCount = orders.filter((o) => o.status === "PROCESSING").length;
  const shippedCount = orders.filter((o) => o.status === "SHIPPED").length;
  const disputedCount = orders.filter((o) => o.status === "DISPUTED").length;
  const totalRevenue = useMemo(
    () => orders.filter((o) => o.status !== "CANCELLED").reduce((sum, o) => sum + o.total_price_idr, 0),
    [orders]
  );
  const withdrawableBalance = Math.max(totalRevenue, 2150000);
  const unreadChatCount = threads.filter((t) => t.unread).length;

  const navItems: Array<{
    id: SellerSection;
    label: string;
    icon: typeof BarChart3;
    badge?: number;
    allowed: boolean;
  }> = [
    { id: "overview", label: "Ringkasan Toko", icon: BarChart3, allowed: true },
    { id: "products", label: "Produk & Inventaris", icon: Box, badge: products.length, allowed: canCatalogRead },
    { id: "orders", label: "Pesanan & Pengiriman", icon: ClipboardList, badge: needProcessCount, allowed: canOrdersRead },
    { id: "chat", label: "Chat Pembeli", icon: MessageSquare, badge: unreadChatCount, allowed: canChat },
    { id: "finance", label: "Keuangan & Saldo", icon: Wallet, allowed: canWithdraw },
    { id: "team", label: "Tim Toko & Sub-Role", icon: Users, badge: members.length, allowed: canManageTeam },
    { id: "settings", label: "Pengaturan Toko", icon: Settings, allowed: canManageShop },
  ];

  const activeThread = threads.find((t) => t.id === activeThreadId) ?? threads[0];

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatDraft.trim()) return;
    setThreads((prev) =>
      prev.map((t) =>
        t.id === activeThread.id
          ? {
              ...t,
              unread: false,
              messages: [...t.messages, { from: "seller", text: chatDraft.trim(), time: "Baru saja" }],
            }
          : t
      )
    );
    setChatDraft("");
  };

  const handleAddMemberSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberEmail.trim()) return;
    setAddingMember(true);
    try {
      await onAddMember(memberEmail.trim(), memberRole);
      setMemberEmail("");
    } finally {
      setAddingMember(false);
    }
  };

  const handleWithdrawSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(withdrawAmount);
    if (!amt || amt <= 0 || amt > withdrawableBalance) return;
    setWithdrawHistory((prev) => [
      { id: "WD-" + Math.floor(2050 + Math.random() * 800), date: "Hari ini", bank: withdrawBank, amount: amt, status: "DIPROSES" },
      ...prev,
    ]);
    onWithdrawRequest(amt, withdrawBank);
  };

  const sidebarBody = (
    <div className="flex h-full flex-col justify-between bg-white border-r border-[#E5E7EB]">
      <div className="overflow-y-auto">
        <div className="border-b border-[#E5E7EB] px-4 py-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-base font-extrabold tracking-tight text-[#00AA5B]">
              nusamart <span className="font-semibold text-[#111827]">seller</span>
            </span>
          </div>

          <div className="flex items-center gap-2.5 pt-1">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#111827] text-xs font-bold text-white shrink-0">
              <Store className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <div className="truncate text-xs font-bold text-[#111827]">{user.shop_name || "Toko Saya"}</div>
              <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#6B7280]">
                <span className="font-medium text-[#008A48]">Official Store</span>
                <span>·</span>
                <span className="font-mono text-[10px]">{user.active_shop_id}</span>
              </div>
            </div>
          </div>
        </div>

        <nav aria-label="Menu Seller Center" className="py-3 px-2 space-y-0.5">
          {navItems.map(({ id, label, icon: Icon, badge, allowed }) => {
            const active = section === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setSection(id);
                  setMobileNavOpen(false);
                }}
                className={`relative flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs transition-colors ${
                  active
                    ? "bg-[#EBFBF3] text-[#008A48] font-semibold"
                    : allowed
                    ? "text-[#374151] font-medium hover:bg-[#F3F4F6] hover:text-[#111827]"
                    : "text-[#9CA3AF] font-medium hover:bg-[#F9FAFB]"
                }`}
              >
                {active && <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-[#00AA5B]" />}
                <span className="flex items-center gap-2.5 truncate">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{label}</span>
                </span>
                {!allowed ? (
                  <Lock className="h-3.5 w-3.5 shrink-0 opacity-60" />
                ) : badge !== undefined && badge > 0 ? (
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                      active ? "bg-[#00AA5B] text-white" : "bg-[#F3F4F6] text-[#374151]"
                    }`}
                  >
                    {badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-[#E5E7EB] p-3 space-y-1.5">
        <div className="px-2 pb-1 text-[11px] text-[#6B7280]">
          Peran: <span className="font-mono font-semibold text-[#111827]">{user.active_shop_role}</span>
        </div>
        <button
          type="button"
          onClick={() => navigate("/")}
          className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#D0D5DD] bg-white px-3 py-2 text-xs font-semibold text-[#374151] hover:bg-[#F9FAFB]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Ke Storefront</span>
        </button>
        <button
          type="button"
          onClick={onLogout}
          className="flex w-full items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-[#B91C1C] hover:bg-[#FEF2F2]"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Keluar</span>
        </button>
      </div>
    </div>
  );

  const renderLocked = (title: string, requiredRoles: string, scope: string) => (
    <Card className="p-8 text-center space-y-3 border-amber-200 bg-amber-50/40">
      <Lock className="mx-auto h-8 w-8 text-amber-700" />
      <h2 className="text-base font-bold text-stone-950">Akses Terbatas — {title}</h2>
      <p className="mx-auto max-w-md text-xs text-stone-600 leading-relaxed">
        Akun Anda login sebagai <strong className="font-mono text-stone-900">{user.active_shop_role}</strong>. Modul{" "}
        <strong>{title}</strong> membutuhkan izin <code className="rounded bg-stone-200 px-1 py-0.5">{scope}</code>{" "}
        yang hanya dimiliki oleh <strong>{requiredRoles}</strong>.
      </p>
    </Card>
  );

  return (
    <div className="flex min-h-screen bg-stone-50 text-stone-900">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 sticky top-0 h-screen">{sidebarBody}</aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-72 max-w-[82vw] h-full shadow-xl">{sidebarBody}</div>
          <div className="flex-1 bg-stone-950/40 p-3 flex justify-end items-start">
            <Button variant="outline" size="icon" onClick={() => setMobileNavOpen(false)} aria-label="Tutup menu">
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Main Seller Workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-stone-200 bg-white px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setMobileNavOpen(true)}>
              <Menu className="h-4 w-4" />
            </Button>
            <div className="min-w-0">
              <h1 className="truncate text-sm sm:text-base font-bold text-stone-950">
                {navItems.find((i) => i.id === section)?.label}
              </h1>
              <p className="hidden sm:block text-[11px] text-stone-500">
                {user.shop_name} · Masuk sebagai {user.name} ({user.active_shop_role})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Badge variant="success">{user.active_shop_role}</Badge>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-6xl w-full mx-auto space-y-6">
          {/* 1. OVERVIEW */}
          {section === "overview" && (
            <>
              {/* Penting Hari Ini (Tokopedia Seller signature strip) */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-stone-900">Penting Hari Ini</h2>
                  <span className="text-xs text-stone-500">Aktivitas yang perlu segera ditangani toko</span>
                </div>
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                  <button
                    type="button"
                    onClick={() => setSection("orders")}
                    className="rounded-xl border border-stone-200 bg-white p-4 text-left hover:border-emerald-400 transition-colors cursor-pointer"
                  >
                    <div className="text-xs font-medium text-stone-500">Pesanan Perlu Diproses</div>
                    <div className="mt-1.5 text-2xl font-extrabold tabular-nums text-emerald-700">{needProcessCount}</div>
                    <div className="mt-1 text-[11px] text-stone-500">Siap packing &amp; cetak resi</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSection("orders")}
                    className="rounded-xl border border-stone-200 bg-white p-4 text-left hover:border-emerald-400 transition-colors cursor-pointer"
                  >
                    <div className="text-xs font-medium text-stone-500">Dalam Pengiriman</div>
                    <div className="mt-1.5 text-2xl font-extrabold tabular-nums text-stone-950">{shippedCount}</div>
                    <div className="mt-1 text-[11px] text-stone-500">Komplain aktif: {disputedCount}</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSection("products")}
                    className="rounded-xl border border-stone-200 bg-white p-4 text-left hover:border-emerald-400 transition-colors cursor-pointer"
                  >
                    <div className="text-xs font-medium text-stone-500">Stok Menipis (&le; 5)</div>
                    <div className="mt-1.5 text-2xl font-extrabold tabular-nums text-amber-700">{lowStockCount}</div>
                    <div className="mt-1 text-[11px] text-stone-500">Dari {products.length} SKU aktif</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSection("chat")}
                    className="rounded-xl border border-stone-200 bg-white p-4 text-left hover:border-emerald-400 transition-colors cursor-pointer"
                  >
                    <div className="text-xs font-medium text-stone-500">Chat Belum Dibalas</div>
                    <div className="mt-1.5 text-2xl font-extrabold tabular-nums text-stone-950">{unreadChatCount}</div>
                    <div className="mt-1 text-[11px] text-stone-500">Kecepatan balas: 4 menit</div>
                  </button>
                </div>
              </div>

              {/* Analytics & Shop Health */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                <Card className="p-5 lg:col-span-2 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-stone-950">Statistik Pendapatan Toko</h3>
                      <p className="text-xs text-stone-500">Ringkasan omzet &amp; saldo siap cair</p>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                      <TrendingUp className="h-3.5 w-3.5" /> +18.4% minggu ini
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="rounded-xl bg-stone-50 p-4">
                      <div className="text-xs text-stone-500">Omzet Tercatat</div>
                      <div className="mt-1 text-2xl font-extrabold tabular-nums text-stone-950">{formatIDR(totalRevenue)}</div>
                    </div>
                    <div className="rounded-xl bg-emerald-50/70 p-4">
                      <div className="text-xs text-emerald-800">Saldo Siap Tarik</div>
                      <div className="mt-1 text-2xl font-extrabold tabular-nums text-emerald-800">{formatIDR(withdrawableBalance)}</div>
                    </div>
                  </div>
                  {/* Crisp vector SVG revenue trend */}
                  <div className="pt-2">
                    <div className="mb-2 flex items-center justify-between text-[11px] text-[#6B7280]">
                      <span className="font-semibold text-[#374151]">Tren Penjualan 7 Hari Terakhir</span>
                      <span className="font-mono">Sen — Min</span>
                    </div>
                    <svg viewBox="0 0 420 110" className="w-full h-28 overflow-visible" role="img" aria-label="Grafik tren penjualan 7 hari">
                      <line x1="0" y1="20" x2="420" y2="20" stroke="#F3F4F6" strokeWidth="1" />
                      <line x1="0" y1="55" x2="420" y2="55" stroke="#F3F4F6" strokeWidth="1" />
                      <line x1="0" y1="90" x2="420" y2="90" stroke="#E5E7EB" strokeWidth="1" />
                      <path
                        d="M 10 72 L 76 58 L 142 64 L 208 42 L 274 30 L 340 46 L 410 18 L 410 90 L 10 90 Z"
                        fill="#00AA5B"
                        fillOpacity="0.09"
                      />
                      <path
                        d="M 10 72 L 76 58 L 142 64 L 208 42 L 274 30 L 340 46 L 410 18"
                        fill="none"
                        stroke="#00AA5B"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      {[
                        { x: 10, y: 72, d: "Sen" },
                        { x: 76, y: 58, d: "Sel" },
                        { x: 142, y: 64, d: "Rab" },
                        { x: 208, y: 42, d: "Kam" },
                        { x: 274, y: 30, d: "Jum" },
                        { x: 340, y: 46, d: "Sab" },
                        { x: 410, y: 18, d: "Min" },
                      ].map((pt) => (
                        <g key={pt.d}>
                          <circle cx={pt.x} cy={pt.y} r="3.5" fill="#FFFFFF" stroke="#00AA5B" strokeWidth="2" />
                          <text x={pt.x} y="106" textAnchor="middle" fill="#6B7280" fontSize="10" fontFamily="Plus Jakarta Sans, sans-serif">
                            {pt.d}
                          </text>
                        </g>
                      ))}
                    </svg>
                  </div>
                </Card>

                <Card className="p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-stone-950">Performa Toko</h3>
                    <Badge variant="success">Sangat Baik</Badge>
                  </div>
                  <div className="space-y-3 text-xs">
                    {[
                      { label: "Kecepatan Balas Chat", val: "98%", ok: true },
                      { label: "Kecepatan Kirim Pesanan", val: "96%", ok: true },
                      { label: "Rating Ulasan Produk", val: "4.9 / 5.0", ok: true },
                      { label: "Tingkat Pembatalan", val: "0.4%", ok: true },
                    ].map((m) => (
                      <div key={m.label} className="flex items-center justify-between border-b border-stone-100 pb-2">
                        <span className="text-stone-600">{m.label}</span>
                        <span className="font-bold text-stone-950">{m.val}</span>
                      </div>
                    ))}
                  </div>
                  <div className="rounded-xl bg-stone-50 p-3 text-[11px] text-stone-600 flex items-start gap-2">
                    <ShieldCheck className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
                    <span>Official Store aktif dengan {members.length} anggota tim sub-role terkonfigurasi.</span>
                  </div>
                </Card>
              </div>
            </>
          )}

          {/* 2. PRODUCTS & INVENTORY */}
          {section === "products" && (
            !canCatalogRead ? (
              renderLocked("Produk & Inventaris", "SELLER_OWNER, SELLER_CATALOG_ADMIN", "shop:catalog:read")
            ) : (
              <div className="space-y-4">
                {!canCatalogWrite && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
                    Mode <strong>Read-Only</strong> untuk peran <code>{user.active_shop_role}</code>. Perubahan produk, harga, dan stok hanya dapat dilakukan oleh <strong>SELLER_OWNER</strong> atau <strong>SELLER_CATALOG_ADMIN</strong>.
                  </div>
                )}
                <MitraInventoryTab
                  products={products}
                  onCreate={onCreateProduct}
                  onUpdate={onUpdateProduct}
                  onDelete={onDeleteProduct}
                />
              </div>
            )
          )}

          {/* 3. ORDERS & FULFILLMENT */}
          {section === "orders" && (
            !canOrdersRead ? (
              renderLocked("Pesanan & Pengiriman", "SELLER_OWNER, SELLER_WAREHOUSE_ADMIN, SELLER_CHAT_ADMIN (read-only)", "shop:orders:read")
            ) : (
              <div className="space-y-4">
                {!canOrdersWrite && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
                    Mode <strong>Read-Only</strong> untuk peran <code>{user.active_shop_role}</code>. Cetak resi &amp; update status pesanan hanya untuk <strong>SELLER_OWNER</strong> dan <strong>SELLER_WAREHOUSE_ADMIN</strong>.
                  </div>
                )}
                <MitraOrdersTab
                  orders={orders}
                  shipments={shipments}
                  onDispatch={onDispatchOrder}
                  onMarkDelivered={onMarkDelivered}
                />
              </div>
            )
          )}

          {/* 4. BUYER CHAT */}
          {section === "chat" && (
            !canChat ? (
              renderLocked("Chat Pembeli", "SELLER_OWNER & SELLER_CHAT_ADMIN", "shop:chat:write")
            ) : (
              <Card className="grid grid-cols-1 lg:grid-cols-12 overflow-hidden min-h-[420px]">
                <div className="border-b lg:border-b-0 lg:border-r border-stone-200 lg:col-span-4 divide-y divide-stone-100">
                  <div className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-stone-600 bg-stone-50">
                    Kotak Masuk Pembeli ({threads.length})
                  </div>
                  {threads.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setActiveThreadId(t.id);
                        setThreads((prev) => prev.map((x) => (x.id === t.id ? { ...x, unread: false } : x)));
                      }}
                      className={`w-full p-4 text-left transition-colors cursor-pointer ${
                        activeThread.id === t.id ? "bg-emerald-50/70" : "hover:bg-stone-50"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-stone-950">{t.buyerName}</span>
                        {t.unread && <Badge variant="success">Baru</Badge>}
                      </div>
                      <div className="mt-0.5 text-[11px] font-medium text-emerald-700 truncate">{t.productRef}</div>
                      <p className="mt-1 text-xs text-stone-500 truncate">{t.messages[t.messages.length - 1]?.text}</p>
                    </button>
                  ))}
                </div>

                <div className="lg:col-span-8 flex flex-col justify-between">
                  <div className="border-b border-stone-200 px-5 py-3.5 bg-stone-50/60">
                    <div className="text-xs font-bold text-stone-950">{activeThread.buyerName}</div>
                    <div className="text-[11px] text-stone-500">Produk ditanyakan: {activeThread.productRef}</div>
                  </div>
                  <div className="flex-1 p-5 space-y-3 overflow-y-auto max-h-72">
                    {activeThread.messages.map((m, idx) => (
                      <div key={idx} className={`flex ${m.from === "seller" ? "justify-end" : "justify-start"}`}>
                        <div
                          className={`max-w-md rounded-xl px-3.5 py-2.5 text-xs ${
                            m.from === "seller"
                              ? "bg-emerald-700 text-white"
                              : "bg-stone-100 text-stone-800"
                          }`}
                        >
                          <p>{m.text}</p>
                          <span className={`mt-1 block text-[10px] ${m.from === "seller" ? "text-emerald-100" : "text-stone-400"}`}>
                            {m.time}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                  <form onSubmit={handleSendChat} className="border-t border-stone-200 p-3 flex gap-2">
                    <Input
                      value={chatDraft}
                      onChange={(e) => setChatDraft(e.target.value)}
                      placeholder="Tulis balasan ke pembeli..."
                    />
                    <Button type="submit" size="sm">
                      <Send className="h-3.5 w-3.5" />
                      <span>Kirim</span>
                    </Button>
                  </form>
                </div>
              </Card>
            )
          )}

          {/* 5. FINANCE & WITHDRAW (OWNER ONLY) */}
          {section === "finance" && (
            !canWithdraw ? (
              renderLocked("Keuangan & Tarik Saldo", "SELLER_OWNER", "shop:finance:withdraw")
            ) : (
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                <Card className="p-6 lg:col-span-5 space-y-4">
                  <div>
                    <span className="text-xs font-semibold text-stone-500">Saldo Penghasilan Siap Tarik</span>
                    <div className="mt-1 text-2xl font-extrabold tabular-nums text-emerald-800">
                      {formatIDR(withdrawableBalance)}
                    </div>
                  </div>
                  <form onSubmit={handleWithdrawSubmit} className="space-y-3 border-t border-stone-100 pt-4">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-stone-700">Rekening Tujuan</label>
                      <Input value={withdrawBank} onChange={(e) => setWithdrawBank(e.target.value)} required />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-stone-700">Nominal Penarikan (IDR)</label>
                      <Input
                        type="number"
                        min={50000}
                        max={withdrawableBalance}
                        value={withdrawAmount}
                        onChange={(e) => setWithdrawAmount(e.target.value)}
                        required
                      />
                    </div>
                    <Button type="submit" className="w-full">
                      Tarik Saldo ke Rekening
                    </Button>
                  </form>
                </Card>

                <Card className="lg:col-span-7 overflow-hidden">
                  <div className="border-b border-stone-200 px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-stone-600">
                    Riwayat Penarikan Dana (Disbursement)
                  </div>
                  <div className="divide-y divide-stone-100 text-xs">
                    {withdrawHistory.map((w) => (
                      <div key={w.id} className="flex items-center justify-between gap-3 px-5 py-3.5">
                        <div>
                          <div className="font-mono font-bold text-stone-900">{w.id} · {w.bank}</div>
                          <div className="text-stone-500">{w.date}</div>
                        </div>
                        <div className="text-right">
                          <div className="font-mono font-bold text-stone-950">{formatIDR(w.amount)}</div>
                          <Badge variant={w.status === "SELESAI" ? "success" : "warning"}>{w.status}</Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>
            )
          )}

          {/* 6. SHOP TEAM & SUB-ROLES (OWNER ONLY) */}
          {section === "team" && (
            !canManageTeam ? (
              renderLocked("Tim Toko & Sub-Role", "SELLER_OWNER", "shop:members:manage")
            ) : (
              <div className="space-y-5">
                <Card className="p-5">
                  <h2 className="text-sm font-bold text-stone-950 flex items-center gap-2">
                    <UserPlus className="h-4 w-4 text-emerald-700" />
                    <span>Undang / Tambah Admin Toko</span>
                  </h2>
                  <p className="mt-0.5 text-xs text-stone-500">
                    Delegasikan operasional toko Official Store tanpa membagikan password Owner.
                  </p>
                  <form onSubmit={handleAddMemberSubmit} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-12">
                    <div className="sm:col-span-6">
                      <Input
                        type="email"
                        required
                        value={memberEmail}
                        onChange={(e) => setMemberEmail(e.target.value)}
                        placeholder="Email akun NusaMart (contoh: buyer@nusamart.id)"
                      />
                    </div>
                    <div className="sm:col-span-4">
                      <select
                        value={memberRole}
                        onChange={(e) => setMemberRole(e.target.value as ShopRole)}
                        className="flex min-h-11 sm:min-h-10 w-full rounded-lg border border-stone-300 bg-white px-3 text-xs font-medium text-stone-900"
                      >
                        <option value="SELLER_CATALOG_ADMIN">Admin Katalog (SELLER_CATALOG_ADMIN)</option>
                        <option value="SELLER_WAREHOUSE_ADMIN">Admin Gudang (SELLER_WAREHOUSE_ADMIN)</option>
                        <option value="SELLER_CHAT_ADMIN">Admin Chat (SELLER_CHAT_ADMIN)</option>
                        <option value="SELLER_OWNER">Owner Toko (SELLER_OWNER)</option>
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <Button type="submit" disabled={addingMember} className="w-full">
                        {addingMember ? "..." : "Tambah"}
                      </Button>
                    </div>
                  </form>
                </Card>

                <Card className="overflow-hidden">
                  <div className="border-b border-stone-200 px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-stone-600">
                    Daftar Anggota Tim ({members.length})
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-stone-200 bg-stone-50 text-[11px] text-stone-600">
                        <tr>
                          <th className="px-5 py-2.5">Anggota</th>
                          <th className="px-5 py-2.5">Sub-Role</th>
                          <th className="px-5 py-2.5">Izin Utama</th>
                          <th className="px-5 py-2.5 text-right">Kelola</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100">
                        {members.map((m) => (
                          <tr key={m.id}>
                            <td className="px-5 py-3">
                              <div className="font-semibold text-stone-950">{m.user_name || m.user_id}</div>
                              <div className="font-mono text-stone-500">{m.user_email}</div>
                            </td>
                            <td className="px-5 py-3">
                              <select
                                value={m.role}
                                disabled={m.user_id === user.id}
                                onChange={(e) => void onUpdateMemberRole(m.id, e.target.value as ShopRole)}
                                className="rounded-md border border-stone-300 bg-white px-2.5 py-1 text-xs font-mono disabled:opacity-60"
                              >
                                <option value="SELLER_OWNER">SELLER_OWNER</option>
                                <option value="SELLER_CATALOG_ADMIN">SELLER_CATALOG_ADMIN</option>
                                <option value="SELLER_WAREHOUSE_ADMIN">SELLER_WAREHOUSE_ADMIN</option>
                                <option value="SELLER_CHAT_ADMIN">SELLER_CHAT_ADMIN</option>
                              </select>
                            </td>
                            <td className="px-5 py-3 text-stone-600">
                              {(m.permissions ?? []).slice(0, 3).join(", ")}
                              {(m.permissions?.length ?? 0) > 3 ? ` +${m.permissions.length - 3}` : ""}
                            </td>
                            <td className="px-5 py-3 text-right">
                              <Button
                                size="sm"
                                variant="ghost"
                                disabled={m.user_id === user.id}
                                onClick={() => void onRemoveMember(m.id)}
                                aria-label="Hapus anggota"
                              >
                                <Trash2 className="h-3.5 w-3.5 text-red-600" />
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Card>
              </div>
            )
          )}

          {/* 7. SHOP SETTINGS (OWNER ONLY) */}
          {section === "settings" && (
            !canManageShop ? (
              renderLocked("Pengaturan Toko", "SELLER_OWNER", "shop:manage")
            ) : (
              <Card className="p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-stone-100 pb-4">
                  <div>
                    <h2 className="text-base font-bold text-stone-950">Informasi &amp; Pengaturan Toko</h2>
                    <p className="text-xs text-stone-500">Konfigurasi identitas toko &amp; ekspedisi pengiriman.</p>
                  </div>
                  <Badge variant="success">OFFICIAL_STORE</Badge>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
                  <div className="rounded-xl border border-stone-200 p-4">
                    <div className="text-stone-500">Shop ID</div>
                    <div className="mt-1 font-mono font-bold text-stone-900">{user.active_shop_id}</div>
                  </div>
                  <div className="rounded-xl border border-stone-200 p-4">
                    <div className="text-stone-500">Nama Toko</div>
                    <div className="mt-1 font-bold text-stone-900">{user.shop_name}</div>
                  </div>
                  <div className="rounded-xl border border-stone-200 p-4">
                    <div className="text-stone-500">Kota Asal Pengiriman</div>
                    <div className="mt-1 font-bold text-stone-900">{user.shop_city || "Jakarta Selatan"}</div>
                  </div>
                  <div className="rounded-xl border border-stone-200 p-4">
                    <div className="text-stone-500">Layanan Kurir Aktif</div>
                    <div className="mt-1 flex items-center gap-1.5 font-semibold text-emerald-700">
                      <CheckCircle2 className="h-4 w-4" /> JNE Express, SiCepat BEST, J&amp;T Reguler
                    </div>
                  </div>
                </div>
              </Card>
            )
          )}
        </main>
      </div>
    </div>
  );
}
