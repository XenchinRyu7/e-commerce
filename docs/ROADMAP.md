# Roadmap Scaling Microservices (MVP → Tokopedia Scale)

Membangun platform e-commerce sekelas Tokopedia tidak dilakukan dengan langsung membuat 20+ microservices di hari pertama. Berikut roadmap evolusi bertahap yang realistis, terutama di lingkungan enterprise/perbankan dengan kontrol infra dan dependency ketat.

---

## Phase 0 — Foundation & Shared Contracts *(Implemented)*
- **0.1**: Struktur monorepo, dokumentasi arsitektur, dan standar folder Clean Architecture.
- **0.2**: Shared packages (`pkg/httputil`, `pkg/middleware`) untuk konsistensi response JSON, logging, request ID, dan header identitas (`X-User-ID`, `X-Admin-ID`).

## Phase 1 — Core Domain MVP *(Implemented)*
Fokus pada alur bisnis inti: user bisa daftar/login, seller bisa tambah produk, buyer bisa checkout.
- **1.1**: `auth-service` (Cluster 1: Register, Login, Token, Role `BUYER` / `SELLER` / `ADMIN`).
- **1.2**: `product-catalog-service` (Cluster 2: Produk, Harga, Stok, Moderasi `ACTIVE`/`BLOCKED`).
- **1.3**: `order-service` (Cluster 3: State Machine `PENDING_PAYMENT → PROCESSING → SHIPPED → DELIVERED → COMPLETED / CANCELLED` + reservasi stok).

## Phase 2 — Dual Gateway Architecture *(Implemented)*
Memisahkan jalur trafik eksternal dan internal demi keamanan.
- **2.1**: `public-api-gateway` (Rate limiting, validasi token eksternal, reverse proxy ke core services).
- **2.2**: `internal-admin-gateway` (Hanya diakses via VPN/Zero-Trust, validasi role admin, inject `X-Admin-ID` + Audit Log).

## Phase 3 — Frontend, Database-per-Service & K8s CI/CD *(Implemented)*
- **3.1**: `apps/storefront` (React + TypeScript + clean feature folder, siap dihubungkan dengan `@etherealui/react`).
- **3.2**: PostgreSQL Database-per-Service (`auth_db`, `catalog_db`, `order_db`), `docker-compose.yml`, manifest Kubernetes (`deploy/k8s/`), dan pipeline `.gitlab-ci.yml`.

---

## Phase 4 — Growth & Event-Driven Architecture *(Next Scaling Step)*
Saat trafik mulai tinggi dan transaksi perlu asynchronous processing:
- **4.1**: Tambahkan **Redis** untuk `cart-service` & caching katalog.
- **4.2**: Pisahkan `inventory-service` dengan pessimistic/optimistic locking untuk mencegah *overselling* saat Flash Sale.
- **4.3**: Tambahkan **Message Broker (Kafka / RabbitMQ)** + **Transactional Outbox Pattern** untuk komunikasi antar service secara async.
- **4.4**: Tambahkan `payment-gateway-service` (VA, QRIS, webhook handler) dan `shipping-service` (ongkir, AWB/resi, tracking).
- **4.5**: Tambahkan `notification-service` (Email, Push, WhatsApp, OTP) yang listen ke event Kafka.

## Phase 5 — Enterprise & Fintech Scale *(Tokopedia-Level Maturity)*
Pemisahan penuh ke 7 Cluster Domain:
- **Cluster 1 (Identity & Back-Office)**: Tambah `internal-iam-service` (SSO karyawan + RBAC granular), `user-service`, `merchant-service` (Official Store & sub-role toko).
- **Cluster 2 (Discovery & Campaign)**: Tambah `search-service` (Elasticsearch), `recommendation-service`, `campaign-promo-service` (Flash Sale & Voucher).
- **Cluster 4 (Fintech & Accounting)**: Tambah `wallet-service` dan `escrow-ledger-service` (double-entry accounting untuk rekber & settlement).
- **Cluster 6 (Trust, Resolution & Comms)**: Tambah `resolution-service` (Pusat Resolusi sengketa), `fraud-risk-service` (real-time scoring), `chat-service` (WebSocket), `review-service`.
- **Cluster 7 (Data & Observability)**: Tambah `analytics-ingestion-service` (Kafka → ClickHouse/BigQuery), OpenTelemetry tracing, Prometheus + Grafana.
