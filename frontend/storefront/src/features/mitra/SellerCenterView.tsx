import { useEffect, useMemo, useRef, useState } from "react";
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
  Store,
  Trash2,
  TrendingUp,
  User as UserIcon,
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
      { from: "seller", text: "Bisa kak, port USB-C1 support 65W + USB-C2 30W bersamaan.", time: "Kemarin" },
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
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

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

  const initials = user.name
    .split(" ")
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() ?? "")
    .join("");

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
    { id: "overview", label: "Ringkasan", icon: BarChart3, allowed: true },
    { id: "products", label: "Produk", icon: Box, badge: products.length, allowed: canCatalogRead },
    { id: "orders", label: "Pesanan", icon: ClipboardList, badge: needProcessCount, allowed: canOrdersRead },
    { id: "chat", label: "Chat", icon: MessageSquare, badge: unreadChatCount, allowed: canChat },
    { id: "finance", label: "Keuangan", icon: Wallet, allowed: canWithdraw },
    { id: "team", label: "Tim Toko", icon: Users, badge: members.length, allowed: canManageTeam },
    { id: "settings", label: "Pengaturan", icon: Settings, allowed: canManageShop },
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
          <span className="text-base font-extrabold tracking-tight text-[#00AA5B]">
            nusamart <span className="font-semibold text-[#111827]">seller</span>
          </span>

          <div className="flex items-center gap-2.5 pt-1">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#111827] text-xs font-bold text-white shrink-0">
              <Store className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <div className="truncate text-xs font-bold text-[#111827]">{user.shop_name || "Toko Saya"}</div>
              <div className="mt-0.5 text-[11px] font-medium text-[#008A48]">Official Store</div>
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

      <div className="border-t border-[#E5E7EB] p-3">
        <button
          type="button"
          onClick={() => navigate("/")}
          className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#D0D5DD] bg-white px-3 py-2 text-xs font-semibold text-[#374151] hover:bg-[#F9FAFB]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Ke Storefront</span>
        </button>
      </div>
    </div>
  );

  const renderLocked = (title: string, requiredRoles: string) => (
    <Card className="p-8 text-center space-y-2">
      <Lock className="mx-auto h-6 w-6 text-[#9CA3AF]" />
      <h2 className="text-sm font-bold text-[#111827]">{title}</h2>
      <p className="text-xs text-[#6B7280]">Hanya tersedia untuk {requiredRoles}.</p>
    </Card>
  );

  return (
    <div className="flex min-h-screen bg-[#F4F5F7] text-[#111827]">
      <aside className="hidden lg:block lg:w-60 lg:shrink-0 sticky top-0 h-screen">{sidebarBody}</aside>

      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-64 max-w-[82vw] h-full shadow-xl">{sidebarBody}</div>
          <div className="flex-1 bg-[#111827]/30 p-3 flex justify-end items-start">
            <Button variant="outline" size="icon" onClick={() => setMobileNavOpen(false)} aria-label="Tutup menu">
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Seller Header with Circular Profile Dropdown */}
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-[#E5E7EB] bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setMobileNavOpen(true)}>
              <Menu className="h-4 w-4" />
            </Button>
            <h1 className="truncate text-sm font-bold text-[#111827]">
              {navItems.find((i) => i.id === section)?.label}
            </h1>
          </div>

          <div className="flex items-center gap-3 shrink-0" ref={profileRef}>
            <Badge variant="success">{user.active_shop_role}</Badge>

            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((v) => !v)}
                aria-label="Menu akun"
                title={user.name}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[#111827] text-xs font-bold text-white ring-2 ring-transparent transition-all hover:ring-[#00AA5B]/40"
              >
                {initials || "S"}
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-60 rounded-xl border border-[#E5E7EB] bg-white py-1.5 shadow-xl z-40">
                  <div className="border-b border-[#F3F4F6] px-4 py-2.5">
                    <div className="text-xs font-bold text-[#111827] truncate">{user.name}</div>
                    <div className="text-[11px] text-[#6B7280] truncate">{user.email}</div>
                  </div>
                  <div className="py-1 text-xs">
                    <button
                      type="button"
                      onClick={() => { setProfileOpen(false); navigate("/"); }}
                      className="flex w-full items-center gap-2.5 px-4 py-2 text-[#374151] hover:bg-[#F9FAFB]"
                    >
                      <Store className="h-4 w-4 text-[#6B7280]" />
                      <span>Ke Storefront</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => { setProfileOpen(false); navigate("/profile"); }}
                      className="flex w-full items-center gap-2.5 px-4 py-2 text-[#374151] hover:bg-[#F9FAFB]"
                    >
                      <UserIcon className="h-4 w-4 text-[#6B7280]" />
                      <span>Profil Saya</span>
                    </button>
                    {canManageShop && (
                      <button
                        type="button"
                        onClick={() => { setProfileOpen(false); setSection("settings"); }}
                        className="flex w-full items-center gap-2.5 px-4 py-2 text-[#374151] hover:bg-[#F9FAFB]"
                      >
                        <Settings className="h-4 w-4 text-[#6B7280]" />
                        <span>Pengaturan Toko</span>
                      </button>
                    )}
                  </div>
                  <div className="border-t border-[#F3F4F6] pt-1 text-xs">
                    <button
                      type="button"
                      onClick={() => { setProfileOpen(false); onLogout(); }}
                      className="flex w-full items-center gap-2.5 px-4 py-2 text-[#B91C1C] hover:bg-[#FEF2F2]"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>Keluar</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-6xl w-full mx-auto space-y-6">
          {/* 1. OVERVIEW */}
          {section === "overview" && (
            <>
              <div className="space-y-3">
                <h2 className="text-sm font-bold text-[#111827]">Penting Hari Ini</h2>
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                  <button
                    type="button"
                    onClick={() => setSection("orders")}
                    className="rounded-xl border border-[#E5E7EB] bg-white p-4 text-left transition-colors hover:border-[#00AA5B]"
                  >
                    <div className="text-xs font-medium text-[#6B7280]">Perlu Diproses</div>
                    <div className="mt-1 text-2xl font-extrabold tabular-nums text-[#008A48]">{needProcessCount}</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSection("orders")}
                    className="rounded-xl border border-[#E5E7EB] bg-white p-4 text-left transition-colors hover:border-[#00AA5B]"
                  >
                    <div className="text-xs font-medium text-[#6B7280]">Dalam Pengiriman</div>
                    <div className="mt-1 text-2xl font-extrabold tabular-nums text-[#111827]">{shippedCount}</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSection("products")}
                    className="rounded-xl border border-[#E5E7EB] bg-white p-4 text-left transition-colors hover:border-[#00AA5B]"
                  >
                    <div className="text-xs font-medium text-[#6B7280]">Stok Menipis</div>
                    <div className="mt-1 text-2xl font-extrabold tabular-nums text-[#B45309]">{lowStockCount}</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSection("chat")}
                    className="rounded-xl border border-[#E5E7EB] bg-white p-4 text-left transition-colors hover:border-[#00AA5B]"
                  >
                    <div className="text-xs font-medium text-[#6B7280]">Chat Belum Dibalas</div>
                    <div className="mt-1 text-2xl font-extrabold tabular-nums text-[#111827]">{unreadChatCount}</div>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                <Card className="p-5 lg:col-span-2 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-[#111827]">Pendapatan Toko</h3>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#008A48]">
                      <TrendingUp className="h-3.5 w-3.5" /> +18.4%
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="rounded-lg bg-[#F9FAFB] p-3.5">
                      <div className="text-xs text-[#6B7280]">Omzet</div>
                      <div className="mt-1 text-xl font-extrabold tabular-nums text-[#111827]">{formatIDR(totalRevenue)}</div>
                    </div>
                    <div className="rounded-lg bg-[#EBFBF3]/70 p-3.5">
                      <div className="text-xs text-[#008A48]">Saldo Siap Tarik</div>
                      <div className="mt-1 text-xl font-extrabold tabular-nums text-[#008A48]">{formatIDR(withdrawableBalance)}</div>
                    </div>
                  </div>
                  <div className="pt-2">
                    <div className="mb-2 flex items-center justify-between text-[11px] text-[#6B7280]">
                      <span className="font-semibold text-[#374151]">7 Hari Terakhir</span>
                      <span className="font-mono">Sen — Min</span>
                    </div>
                    <svg viewBox="0 0 420 110" className="w-full h-28 overflow-visible" role="img" aria-label="Grafik penjualan 7 hari">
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
                          <text x={pt.x} y="106" textAnchor="middle" fill="#6B7280" fontSize="10">
                            {pt.d}
                          </text>
                        </g>
                      ))}
                    </svg>
                  </div>
                </Card>

                <Card className="p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-[#111827]">Performa Toko</h3>
                    <Badge variant="success">98 / 100</Badge>
                  </div>
                  <div className="space-y-3 text-xs">
                    {[
                      { label: "Kecepatan Balas Chat", val: "98%" },
                      { label: "Kecepatan Kirim", val: "96%" },
                      { label: "Rating Produk", val: "4.9 / 5.0" },
                      { label: "Komplain Aktif", val: String(disputedCount) },
                    ].map((m) => (
                      <div key={m.label} className="flex items-center justify-between border-b border-[#F3F4F6] pb-2">
                        <span className="text-[#6B7280]">{m.label}</span>
                        <span className="font-bold tabular-nums text-[#111827]">{m.val}</span>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>
            </>
          )}

          {/* 2. PRODUCTS */}
          {section === "products" && (
            !canCatalogRead ? (
              renderLocked("Produk", "Owner Toko & Admin Katalog")
            ) : (
              <div className="space-y-4">
                {!canCatalogWrite && (
                  <div className="rounded-lg border border-[#FDE68A] bg-[#FFFBEB] px-4 py-2.5 text-xs text-[#92400E]">
                    Mode baca saja ({user.active_shop_role}).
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

          {/* 3. ORDERS */}
          {section === "orders" && (
            !canOrdersRead ? (
              renderLocked("Pesanan", "Owner Toko, Admin Gudang, & Admin Chat")
            ) : (
              <div className="space-y-4">
                {!canOrdersWrite && (
                  <div className="rounded-lg border border-[#FDE68A] bg-[#FFFBEB] px-4 py-2.5 text-xs text-[#92400E]">
                    Mode baca saja ({user.active_shop_role}).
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

          {/* 4. CHAT */}
          {section === "chat" && (
            !canChat ? (
              renderLocked("Chat Pembeli", "Owner Toko & Admin Chat")
            ) : (
              <Card className="grid grid-cols-1 lg:grid-cols-12 overflow-hidden min-h-[420px]">
                <div className="border-b lg:border-b-0 lg:border-r border-[#E5E7EB] lg:col-span-4 divide-y divide-[#F3F4F6]">
                  <div className="px-4 py-3 text-xs font-bold text-[#374151] bg-[#F9FAFB]">
                    Pesan ({threads.length})
                  </div>
                  {threads.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setActiveThreadId(t.id);
                        setThreads((prev) => prev.map((x) => (x.id === t.id ? { ...x, unread: false } : x)));
                      }}
                      className={`w-full p-4 text-left transition-colors ${
                        activeThread.id === t.id ? "bg-[#EBFBF3]/60" : "hover:bg-[#F9FAFB]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#111827]">{t.buyerName}</span>
                        {t.unread && <Badge variant="success">Baru</Badge>}
                      </div>
                      <div className="mt-0.5 text-[11px] font-medium text-[#008A48] truncate">{t.productRef}</div>
                      <p className="mt-1 text-xs text-[#6B7280] truncate">{t.messages[t.messages.length - 1]?.text}</p>
                    </button>
                  ))}
                </div>

                <div className="lg:col-span-8 flex flex-col justify-between">
                  <div className="border-b border-[#E5E7EB] px-5 py-3.5 bg-[#F9FAFB]">
                    <div className="text-xs font-bold text-[#111827]">{activeThread.buyerName}</div>
                    <div className="text-[11px] text-[#6B7280]">{activeThread.productRef}</div>
                  </div>
                  <div className="flex-1 p-5 space-y-3 overflow-y-auto max-h-72">
                    {activeThread.messages.map((m, idx) => (
                      <div key={idx} className={`flex ${m.from === "seller" ? "justify-end" : "justify-start"}`}>
                        <div
                          className={`max-w-md rounded-xl px-3.5 py-2.5 text-xs ${
                            m.from === "seller"
                              ? "bg-[#00AA5B] text-white"
                              : "bg-[#F3F4F6] text-[#1F2937]"
                          }`}
                        >
                          <p>{m.text}</p>
                          <span className={`mt-1 block text-[10px] ${m.from === "seller" ? "text-emerald-50" : "text-[#9CA3AF]"}`}>
                            {m.time}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                  <form onSubmit={handleSendChat} className="border-t border-[#E5E7EB] p-3 flex gap-2">
                    <Input
                      value={chatDraft}
                      onChange={(e) => setChatDraft(e.target.value)}
                      placeholder="Tulis pesan..."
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

          {/* 5. FINANCE */}
          {section === "finance" && (
            !canWithdraw ? (
              renderLocked("Keuangan & Saldo", "Owner Toko")
            ) : (
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                <Card className="p-6 lg:col-span-5 space-y-4">
                  <div>
                    <span className="text-xs text-[#6B7280]">Saldo Siap Tarik</span>
                    <div className="mt-1 text-2xl font-extrabold tabular-nums text-[#008A48]">
                      {formatIDR(withdrawableBalance)}
                    </div>
                  </div>
                  <form onSubmit={handleWithdrawSubmit} className="space-y-3 border-t border-[#F3F4F6] pt-4">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#374151]">Rekening Tujuan</label>
                      <Input value={withdrawBank} onChange={(e) => setWithdrawBank(e.target.value)} required />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#374151]">Nominal (IDR)</label>
                      <Input
                        type="number"
                        min={50000}
                        max={withdrawableBalance}
                        value={withdrawAmount}
                        onChange={(e) => setWithdrawAmount(e.target.value)}
                        required
                      />
                    </div>
                    <Button type="submit" className="w-full">Tarik Saldo</Button>
                  </form>
                </Card>

                <Card className="lg:col-span-7 overflow-hidden">
                  <div className="border-b border-[#E5E7EB] px-5 py-3.5 text-xs font-bold text-[#374151]">
                    Riwayat Penarikan
                  </div>
                  <div className="divide-y divide-[#F3F4F6] text-xs">
                    {withdrawHistory.map((w) => (
                      <div key={w.id} className="flex items-center justify-between gap-3 px-5 py-3.5">
                        <div>
                          <div className="font-mono font-bold text-[#111827]">{w.id} · {w.bank}</div>
                          <div className="text-[#6B7280]">{w.date}</div>
                        </div>
                        <div className="text-right">
                          <div className="font-mono font-bold text-[#111827]">{formatIDR(w.amount)}</div>
                          <Badge variant={w.status === "SELESAI" ? "success" : "warning"}>{w.status}</Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>
            )
          )}

          {/* 6. TEAM */}
          {section === "team" && (
            !canManageTeam ? (
              renderLocked("Tim Toko", "Owner Toko")
            ) : (
              <div className="space-y-5">
                <Card className="p-5">
                  <h2 className="text-sm font-bold text-[#111827] flex items-center gap-2">
                    <UserPlus className="h-4 w-4 text-[#00AA5B]" />
                    <span>Tambah Admin Toko</span>
                  </h2>
                  <form onSubmit={handleAddMemberSubmit} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-12">
                    <div className="sm:col-span-6">
                      <Input
                        type="email"
                        required
                        value={memberEmail}
                        onChange={(e) => setMemberEmail(e.target.value)}
                        placeholder="Email akun NusaMart"
                      />
                    </div>
                    <div className="sm:col-span-4">
                      <select
                        value={memberRole}
                        onChange={(e) => setMemberRole(e.target.value as ShopRole)}
                        className="h-10 w-full rounded-lg border border-[#D0D5DD] bg-white px-3 text-xs font-medium text-[#111827]"
                      >
                        <option value="SELLER_CATALOG_ADMIN">Admin Katalog</option>
                        <option value="SELLER_WAREHOUSE_ADMIN">Admin Gudang</option>
                        <option value="SELLER_CHAT_ADMIN">Admin Chat</option>
                        <option value="SELLER_OWNER">Owner Toko</option>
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
                  <div className="border-b border-[#E5E7EB] px-5 py-3.5 text-xs font-bold text-[#374151]">
                    Anggota Tim ({members.length})
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[#E5E7EB] bg-[#F9FAFB] text-[11px] text-[#6B7280]">
                        <tr>
                          <th className="px-5 py-2.5">Nama</th>
                          <th className="px-5 py-2.5">Peran</th>
                          <th className="px-5 py-2.5 text-right">Hapus</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F3F4F6]">
                        {members.map((m) => (
                          <tr key={m.id}>
                            <td className="px-5 py-3">
                              <div className="font-semibold text-[#111827]">{m.user_name || m.user_id}</div>
                              <div className="font-mono text-[#6B7280]">{m.user_email}</div>
                            </td>
                            <td className="px-5 py-3">
                              <select
                                value={m.role}
                                disabled={m.user_id === user.id}
                                onChange={(e) => void onUpdateMemberRole(m.id, e.target.value as ShopRole)}
                                className="rounded-md border border-[#D0D5DD] bg-white px-2.5 py-1 text-xs font-mono disabled:opacity-60"
                              >
                                <option value="SELLER_OWNER">SELLER_OWNER</option>
                                <option value="SELLER_CATALOG_ADMIN">SELLER_CATALOG_ADMIN</option>
                                <option value="SELLER_WAREHOUSE_ADMIN">SELLER_WAREHOUSE_ADMIN</option>
                                <option value="SELLER_CHAT_ADMIN">SELLER_CHAT_ADMIN</option>
                              </select>
                            </td>
                            <td className="px-5 py-3 text-right">
                              <Button
                                size="sm"
                                variant="ghost"
                                disabled={m.user_id === user.id}
                                onClick={() => void onRemoveMember(m.id)}
                                aria-label="Hapus anggota"
                              >
                                <Trash2 className="h-3.5 w-3.5 text-[#DC2626]" />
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

          {/* 7. SETTINGS */}
          {section === "settings" && (
            !canManageShop ? (
              renderLocked("Pengaturan Toko", "Owner Toko")
            ) : (
              <Card className="p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-[#F3F4F6] pb-3">
                  <h2 className="text-base font-bold text-[#111827]">Informasi Toko</h2>
                  <Badge variant="success">Official Store</Badge>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
                  <div className="rounded-lg border border-[#E5E7EB] p-3.5">
                    <div className="text-[#6B7280]">Nama Toko</div>
                    <div className="mt-1 font-bold text-[#111827]">{user.shop_name}</div>
                  </div>
                  <div className="rounded-lg border border-[#E5E7EB] p-3.5">
                    <div className="text-[#6B7280]">Kota Asal</div>
                    <div className="mt-1 font-bold text-[#111827]">{user.shop_city || "Jakarta Selatan"}</div>
                  </div>
                  <div className="rounded-lg border border-[#E5E7EB] p-3.5 sm:col-span-2">
                    <div className="text-[#6B7280]">Kurir Aktif</div>
                    <div className="mt-1 flex items-center gap-1.5 font-semibold text-[#008A48]">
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
