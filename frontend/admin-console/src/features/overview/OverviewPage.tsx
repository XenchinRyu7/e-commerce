import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import type { AuditEntry, ExternalUser, Order, Payment, Product, Shipment, Shop } from "../../domain/types";
import { formatIDR, formatIDRCompact, formatRelative } from "../../utils/format";
import {
  EmptyState,
  ErrorState,
  LinkAction,
  LoadingRows,
  MetricStrip,
  PageHeader,
  Section,
  Segmented,
  StateBadge,
  TableWrap,
} from "../../components/ui/ops";
import type { Tone } from "../../utils/labels";

interface OverviewPageProps {
  products: Product[];
  orders: Order[];
  payments: Payment[];
  shipments: Shipment[];
  users: ExternalUser[];
  shops: Shop[];
  auditLogs: AuditEntry[];
  loading: boolean;
  error: string;
  onRetry: () => void;
}

type Timeframe = "today" | "yesterday" | "week" | "month";

const TIMEFRAME_META: Record<
  Timeframe,
  {
    label: string;
    compare: string;
    multiplier: number;
    deltaGmv: string;
    deltaOrders: string;
    deltaAov: string;
    prevFactor: number;
    series: Array<{ label: string; gmvM: number }>;
  }
> = {
  today: {
    label: "Hari ini",
    compare: "vs kemarin",
    multiplier: 1,
    deltaGmv: "+6,4%",
    deltaOrders: "+4,2%",
    deltaAov: "+2,1%",
    prevFactor: 0.94,
    series: [
      { label: "08:00", gmvM: 3.2 },
      { label: "10:00", gmvM: 5.8 },
      { label: "12:00", gmvM: 9.4 },
      { label: "14:00", gmvM: 7.9 },
      { label: "16:00", gmvM: 11.2 },
      { label: "18:00", gmvM: 14.6 },
      { label: "20:00", gmvM: 16.1 },
    ],
  },
  yesterday: {
    label: "Kemarin",
    compare: "vs H-2",
    multiplier: 0.94,
    deltaGmv: "+2,1%",
    deltaOrders: "+1,8%",
    deltaAov: "+0,3%",
    prevFactor: 0.98,
    series: [
      { label: "08:00", gmvM: 2.9 },
      { label: "10:00", gmvM: 5.1 },
      { label: "12:00", gmvM: 8.6 },
      { label: "14:00", gmvM: 7.4 },
      { label: "16:00", gmvM: 10.1 },
      { label: "18:00", gmvM: 13.2 },
      { label: "20:00", gmvM: 15.0 },
    ],
  },
  week: {
    label: "Minggu ini",
    compare: "vs minggu lalu",
    multiplier: 6.4,
    deltaGmv: "+11,8%",
    deltaOrders: "+9,5%",
    deltaAov: "+2,0%",
    prevFactor: 0.89,
    series: [
      { label: "Sen", gmvM: 21.4 },
      { label: "Sel", gmvM: 24.8 },
      { label: "Rab", gmvM: 23.1 },
      { label: "Kam", gmvM: 28.6 },
      { label: "Jum", gmvM: 32.4 },
      { label: "Sab", gmvM: 36.2 },
      { label: "Min", gmvM: 34.0 },
    ],
  },
  month: {
    label: "Bulan ini",
    compare: "vs bulan lalu",
    multiplier: 24.5,
    deltaGmv: "+14,2%",
    deltaOrders: "+12,1%",
    deltaAov: "+1,9%",
    prevFactor: 0.87,
    series: [
      { label: "1 Des", gmvM: 112 },
      { label: "3 Des", gmvM: 128 },
      { label: "5 Des", gmvM: 138 },
      { label: "7 Des", gmvM: 149 },
      { label: "9 Des", gmvM: 174 },
      { label: "10 Des", gmvM: 192 },
      { label: "11 Des", gmvM: 215 },
    ],
  },
};

const W = 640;
const H = 220;
const PAD = { l: 40, r: 12, t: 12, b: 26 };

function GmvChart({ series, prevFactor }: { series: Array<{ label: string; gmvM: number }>; prevFactor: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const prev = series.map((s, i) => s.gmvM * prevFactor * (0.96 + ((i * 7) % 5) / 50));
  const maxY = Math.max(...series.map((s) => s.gmvM), ...prev) * 1.12;
  const iw = W - PAD.l - PAD.r;
  const ih = H - PAD.t - PAD.b;
  const x = (i: number) => PAD.l + (i * iw) / Math.max(1, series.length - 1);
  const y = (v: number) => PAD.t + ih - (v / maxY) * ih;

  const line = series.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.gmvM).toFixed(1)}`).join(" ");
  const prevLine = prev.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const area = `${line} L${x(series.length - 1)},${PAD.t + ih} L${x(0)},${PAD.t + ih} Z`;
  const ticks = [0, 0.25, 0.5, 0.75, 1];

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-[240px] w-full"
        role="img"
        aria-label="Tren GMV"
        onMouseLeave={() => setHover(null)}
      >
        <defs>
          <linearGradient id="gmvFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0b7a4b" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#0b7a4b" stopOpacity="0" />
          </linearGradient>
        </defs>
        {ticks.map((r) => (
          <g key={r}>
            <line x1={PAD.l} x2={W - PAD.r} y1={y(maxY * r)} y2={y(maxY * r)} stroke="#efeff2" />
            <text x={PAD.l - 8} y={y(maxY * r) + 3} textAnchor="end" fontSize="10" fill="#a3a3ad" fontFamily="Geist Mono, monospace">
              {Math.round(maxY * r)}
            </text>
          </g>
        ))}
        <path d={area} fill="url(#gmvFill)" />
        <path d={prevLine} fill="none" stroke="#c4c4cc" strokeWidth="1.25" strokeDasharray="3 3" />
        <path d={line} fill="none" stroke="#0b7a4b" strokeWidth="1.75" strokeLinejoin="round" strokeLinecap="round" />
        {series.map((p, i) => (
          <g key={p.label}>
            <text x={x(i)} y={H - 8} textAnchor="middle" fontSize="10" fill="#8b8b95" fontFamily="Geist Mono, monospace">
              {p.label}
            </text>
            <rect
              x={x(i) - iw / series.length / 2}
              y={PAD.t}
              width={iw / series.length}
              height={ih}
              fill="transparent"
              onMouseEnter={() => setHover(i)}
            />
          </g>
        ))}
        {hover !== null && (
          <g pointerEvents="none">
            <line x1={x(hover)} x2={x(hover)} y1={PAD.t} y2={PAD.t + ih} stroke="#d5d5db" />
            <circle cx={x(hover)} cy={y(prev[hover])} r="3" fill="#fff" stroke="#a3a3ad" strokeWidth="1.5" />
            <circle cx={x(hover)} cy={y(series[hover].gmvM)} r="3.5" fill="#fff" stroke="#0b7a4b" strokeWidth="2" />
          </g>
        )}
      </svg>
      {hover !== null && (
        <div
          className="pointer-events-none absolute top-2 rounded-md border border-line bg-surface px-2.5 py-2 text-[12px] shadow-[0_6px_20px_rgba(12,12,16,0.08)]"
          style={{ left: `calc(${(x(hover) / W) * 100}% + ${hover > series.length / 2 ? "-150px" : "12px"})` }}
        >
          <div className="mb-1 font-mono text-faint">{series[hover].label}</div>
          <div className="flex items-center justify-between gap-6">
            <span className="flex items-center gap-1.5 text-muted">
              <span className="h-0.5 w-3 rounded bg-accent" />
              Periode ini
            </span>
            <span className="font-mono font-medium text-ink">Rp {series[hover].gmvM.toFixed(1)} jt</span>
          </div>
          <div className="flex items-center justify-between gap-6">
            <span className="flex items-center gap-1.5 text-muted">
              <span className="h-0.5 w-3 rounded bg-faint" />
              Sebelumnya
            </span>
            <span className="font-mono text-ink-2">Rp {prev[hover].toFixed(1)} jt</span>
          </div>
        </div>
      )}
    </div>
  );
}

const TONE_DOT: Record<Tone, string> = {
  danger: "bg-danger",
  warn: "bg-warn",
  info: "bg-info",
  ok: "bg-ok",
  neutral: "bg-faint",
};

export function OverviewPage({ products, orders, payments, shipments, users, shops, loading, error, onRetry }: OverviewPageProps) {
  const navigate = useNavigate();
  const [timeframe, setTimeframe] = useState<Timeframe>("today");
  const tf = TIMEFRAME_META[timeframe];

  const rawGmv = orders.reduce((s, o) => s + o.total_price_idr, 0);
  const gmv = Math.round(rawGmv * tf.multiplier);
  const netRevenue = Math.round(gmv * 0.04);
  const orderCount = Math.max(orders.length, Math.round(orders.length * tf.multiplier));
  const aov = orderCount > 0 ? Math.round(gmv / orderCount) : 0;

  const activeBuyers = users.filter((u) => u.status === "ACTIVE" && u.role === "BUYER").length;
  const activeMerchants = shops.filter((s) => s.active).length;
  const cancelled = orders.filter((o) => o.status === "CANCELLED").length;
  const disputed = orders.filter((o) => o.status === "DISPUTED").length;
  const pct = (n: number) => (orders.length ? `${((n / orders.length) * 100).toFixed(1).replace(".", ",")}%` : "0%");

  const queue = [
    { tone: "danger" as Tone, label: "Sengketa terbuka", count: disputed, to: "/orders" },
    { tone: "warn" as Tone, label: "Pembayaran tertunda", count: payments.filter((p) => p.status === "PENDING").length, to: "/finance" },
    { tone: "danger" as Tone, label: "Pengiriman gagal", count: shipments.filter((s) => s.status === "FAILED").length, to: "/logistics" },
    { tone: "warn" as Tone, label: "Menunggu pickup", count: shipments.filter((s) => s.status === "PICKUP_REQUESTED").length, to: "/logistics" },
    { tone: "info" as Tone, label: "Escrow ditahan", count: payments.filter((p) => p.escrow_status.startsWith("HELD")).length, to: "/finance" },
    { tone: "warn" as Tone, label: "Produk diblokir", count: products.filter((p) => p.status === "BLOCKED").length, to: "/moderation" },
    { tone: "danger" as Tone, label: "Akun dibekukan", count: users.filter((u) => u.status === "FROZEN").length, to: "/fraud" },
  ].filter((q) => q.count > 0);

  const categories = useMemo(() => {
    const map = new Map<string, { category: string; sku: number; stock: number; value: number }>();
    for (const p of products) {
      const cur = map.get(p.category) ?? { category: p.category, sku: 0, stock: 0, value: 0 };
      cur.sku += 1;
      cur.stock += p.stock;
      cur.value += p.price_idr * Math.max(1, Math.min(p.stock, 5));
      map.set(p.category, cur);
    }
    const list = [...map.values()].sort((a, b) => b.value - a.value);
    const total = list.reduce((s, c) => s + c.value, 0) || 1;
    return list.map((c) => ({ ...c, share: (c.value / total) * 100 }));
  }, [products]);

  const recent = useMemo(
    () => [...orders].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 7),
    [orders],
  );

  const v = (s: string) => (loading && orders.length === 0 ? "—" : s);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Overview"
        actions={
          <Segmented
            value={timeframe}
            onChange={setTimeframe}
            options={(Object.keys(TIMEFRAME_META) as Timeframe[]).map((k) => ({ value: k, label: TIMEFRAME_META[k].label }))}
          />
        }
      />

      {error && <ErrorState message={error} onRetry={onRetry} />}

      <div className="space-y-px overflow-hidden rounded-lg border border-line bg-line">
        <MetricStrip
          bare
          items={[
            { label: "GMV", value: v(formatIDRCompact(gmv)), delta: tf.deltaGmv, deltaTone: "up", subtext: tf.compare, onClick: () => navigate("/orders") },
            { label: "Net revenue", value: v(formatIDRCompact(netRevenue)), delta: tf.deltaGmv, deltaTone: "up", subtext: tf.compare, onClick: () => navigate("/finance") },
            { label: "Pesanan", value: v(orderCount.toLocaleString("id-ID")), delta: tf.deltaOrders, deltaTone: "up", subtext: tf.compare, onClick: () => navigate("/orders") },
            { label: "AOV", value: v(formatIDRCompact(aov)), delta: tf.deltaAov, deltaTone: "up", subtext: tf.compare },
          ]}
        />
        <MetricStrip
          bare
          size="sm"
          items={[
            { label: "Buyer aktif", value: v(activeBuyers.toLocaleString("id-ID")), onClick: () => navigate("/fraud") },
            { label: "Merchant aktif", value: v(activeMerchants.toLocaleString("id-ID")), onClick: () => navigate("/merchandising") },
            { label: "Cancel rate", value: v(pct(cancelled)), onClick: () => navigate("/orders") },
            { label: "Dispute rate", value: v(pct(disputed)), deltaTone: disputed ? "down" : "neutral", onClick: () => navigate("/orders") },
          ]}
        />
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <Section
          title="GMV"
          className="xl:col-span-8"
          action={
            <div className="flex items-center gap-4 text-[12px] text-muted">
              <span className="flex items-center gap-1.5">
                <span className="h-0.5 w-3 rounded bg-accent" />
                {tf.label}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-0 w-3 border-t border-dashed border-faint" />
                Sebelumnya
              </span>
              <span className="font-mono text-faint">jt</span>
            </div>
          }
          flush={false}
        >
          <GmvChart series={tf.series} prevFactor={tf.prevFactor} />
        </Section>

        <Section title="Perlu tindakan" count={queue.length} className="xl:col-span-4">
          {loading && orders.length === 0 ? (
            <LoadingRows rows={5} />
          ) : queue.length === 0 ? (
            <EmptyState message="Antrean kosong" />
          ) : (
            <ul className="divide-y divide-line">
              {queue.map((q) => (
                <li key={q.label}>
                  <button
                    type="button"
                    onClick={() => navigate(q.to)}
                    className="group flex h-12 w-full items-center gap-3 px-4 text-left transition-colors hover:bg-hover"
                  >
                    <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${TONE_DOT[q.tone]}`} />
                    <span className="flex-1 truncate text-[13px] text-ink-2">{q.label}</span>
                    <span className="font-mono text-[15px] font-medium text-ink tnum">{q.count}</span>
                    <ChevronRight className="h-3.5 w-3.5 text-faint transition-colors group-hover:text-ink" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <Section
          title="Kategori"
          count={categories.length}
          className="xl:col-span-4"
          action={<LinkAction onClick={() => navigate("/merchandising")}>Kelola</LinkAction>}
        >
          {categories.length === 0 ? (
            <EmptyState message="Belum ada katalog" />
          ) : (
            <TableWrap>
              <table className="ops-table">
                <thead>
                  <tr>
                    <th>Kategori</th>
                    <th className="num">SKU</th>
                    <th className="num">Stok</th>
                    <th className="w-[36%]">Porsi</th>
                  </tr>
                </thead>
                <tbody>
                  {categories.map((c) => (
                    <tr key={c.category}>
                      <td className="strong">{c.category}</td>
                      <td className="num">{c.sku}</td>
                      <td className="num">{c.stock.toLocaleString("id-ID")}</td>
                      <td>
                        <div className="flex items-center gap-2">
                          <div className="h-1 flex-1 overflow-hidden rounded-full bg-subtle">
                            <div className="h-full rounded-full bg-ink" style={{ width: `${c.share}%` }} />
                          </div>
                          <span className="w-9 text-right font-mono text-[12px] text-ink">{Math.round(c.share)}%</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
          )}
        </Section>

        <Section
          title="Pesanan terbaru"
          className="xl:col-span-8"
          action={<LinkAction onClick={() => navigate("/orders")}>Semua</LinkAction>}
        >
          {loading && orders.length === 0 ? (
            <LoadingRows rows={6} />
          ) : recent.length === 0 ? (
            <EmptyState message="Belum ada pesanan" />
          ) : (
            <TableWrap>
              <table className="ops-table">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Produk</th>
                    <th className="num">Total</th>
                    <th>Status</th>
                    <th className="num">Waktu</th>
                  </tr>
                </thead>
                <tbody>
                  {recent.map((o) => (
                    <tr key={o.id} className="cursor-pointer" onClick={() => navigate("/orders")}>
                      <td className="id">{o.id}</td>
                      <td className="strong max-w-[200px] truncate">
                        {o.product_name}
                        {o.quantity > 1 && <span className="ml-1 font-mono text-[12px] text-faint">×{o.quantity}</span>}
                      </td>
                      <td className="num text-ink">{formatIDR(o.total_price_idr)}</td>
                      <td>
                        <StateBadge domain="order" value={o.status} />
                      </td>
                      <td className="num text-[12px] text-muted">{formatRelative(o.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
          )}
        </Section>
      </div>
    </div>
  );
}
