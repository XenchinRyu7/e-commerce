# NusaMart Implementation Plan & Backlog Tracker

Dokumen ini memetakan status implementasi arsitektur 7 Cluster Domain NusaMart dari MVP hingga skala penuh (Tokopedia-grade), beserta kredensial akses dan daftar fitur yang belum diimplementasikan.

---

## 1. Informasi Login 3 Role Utama

| Zona | Aplikasi & URL | Role | Email | Password |
| :--- | :--- | :--- | :--- | :--- |
| **DMZ (Publik)** | Storefront (`http://localhost:3000/login`) | **Customer** | `customer@nusamart.id` | `NusaMart@2026!` |
| **DMZ (Publik)** | Storefront (`http://localhost:3000/login`) | **Mitra Toko** | `mitra@nusamart.id` | `NusaMart@2026!` |
| **Internal (VPN)** | Admin Console (`http://localhost:3001/login`) | **Super Admin** | `superadmin@ops.nusamart.id` | `NusaOps#2026` |
| **Internal (VPN)** | Admin Console (`http://localhost:3001/login`) | **Trust & Safety** | `trust@ops.nusamart.id` | `NusaOps#2026` |
| **Internal (VPN)** | Admin Console (`http://localhost:3001/login`) | **CS Agent** | `cs@ops.nusamart.id` | `NusaOps#2026` |
| **Internal (VPN)** | Admin Console (`http://localhost:3001/login`) | **Finance Ops** | `finance@ops.nusamart.id` | `NusaOps#2026` |

> **Catatan Isolasi Zona:** Akun `CUSTOMER`/`MITRA` tidak bisa login di Admin Console (`:3001`), dan akun staf internal tidak ada di `auth-service` publik (`:8081`).

---

## 2. Status Implementasi Saat Ini (Main + Sprint 2)

### Sudah Selesai di `main` (Phase 0 s/d Phase 4 + Zone Separation)
- **Cluster 1:** `auth-service` (Register Customer, Login, Password Policy ketat, Upgrade Customer -> Mitra), `internal-iam-service` (Staff Login terpisah, RBAC, Append-only Audit Log).
- **Cluster 2:** `product-catalog-service` (Katalog aktif, reservasi stok, moderasi internal).
- **Cluster 3:** `cart-service`, `order-service` (State machine `PENDING_PAYMENT -> PROCESSING -> SHIPPED -> DELIVERED -> COMPLETED / CANCELLED / DISPUTED`).
- **Cluster 4:** `payment-service` (VA BCA, VA Mandiri, QRIS, status Escrow `HELD_IN_ESCROW`, callback otomatis ke `order-service`).
- **Cluster 5:** `shipping-service` (Tarif kurir JNE/SiCepat/GoSend, request pickup, generator resi AWB, callback ke `order-service`).
- **Dual Gateway:** `public-api-gateway (:8080)` dan `internal-admin-gateway (:8090)` (strict `INTERNAL_JWT_SECRET`, `aud: "internal"`, RBAC per endpoint, auto-audit recorder).
- **Dual Frontend:** `frontend/storefront (:3000)` (DMZ) dan `frontend/admin-console (:3001)` (Internal Ops).

### Sedang Dikerjakan di Sprint 2 (`feat/sprint-2-mitra-monitor-governance`)
- **Mitra Management Dashboard (`/mitra` di Storefront):**
  - Ringkasan Toko (KPI produk aktif, stok menipis, pesanan masuk, total omzet).
  - Manajemen Inventaris SKU (List milik Mitra, Tambah Produk, Edit Harga & Stok inline, Hapus SKU).
  - Manajemen Pesanan Masuk Mitra (Proses pesanan, Request Pickup Kurir / Cetak Resi AWB).
- **Admin Monitor Dashboard (`/monitor` di Admin Console):**
  - Live Service Health & Latency Probe ke seluruh 7 backend service + 2 gateway (`GET /internal/v1/system/health`).
  - Breakdown Order State Machine & distribusi dana Escrow.
- **Governance & RBAC Dashboard (`/governance` di Admin Console):**
  - Tambah staf internal baru (`POST /internal/v1/staff`) & Aktif/Nonaktifkan akun staf (`PATCH /internal/v1/staff/{id}/status`).
  - Matriks Hak Akses (RBAC Permission Matrix) antar peran internal.
  - Pencarian & filter Audit Log real-time.
- **Operasional Pesanan & Intervensi CS/Admin (`/orders` di Admin Console):**
  - Override status pesanan (`PATCH /internal/v1/orders/{id}/status`) untuk penyelesaian sengketa/pembatalan oleh `SUPER_ADMIN` & `CS_AGENT`.

---

## 3. Plan Sebelumnya yang Belum Terimplementasi (Backlog Phase 5+)

Berikut komponen dari cetak biru skala penuh Tokopedia yang **belum dibuat** dan siap dikerjakan bertahap pada sprint berikutnya:

### Prioritas Tinggi (Integrasi Produksi & Persistensi)
1. **PostgreSQL Repository Adapter (`database/sql` / `pgx`):**
   - Saat ini seluruh repository Go masih menggunakan in-memory store (zero dependency) sementara file SQL migration (`migrations/*.sql`) sudah tersedia.
   - Langkah selanjutnya: implementasi `Postgres*Repository` di masing-masing service tanpa mengubah layer `domain/` dan `usecase/`.
2. **Redis Integration (`cart-service` & Cache Katalog):**
   - Pindahkan penyimpanan keranjang dan rate-limiter gateway ke Redis.
3. **Event-Driven Messaging (Kafka / RabbitMQ + Outbox Pattern):**
   - Ganti callback HTTP sinkron (`payment -> order`, `shipping -> order`) menjadi event async (`payment.settled`, `shipment.dispatched`) agar tahan kegagalan parsial.

### Prioritas Menengah (Cluster 1, 2, 4)
4. **`user-service` & `merchant-service` (Cluster 1):**
   - Buku alamat pembeli, membership tier, sub-role toko (Owner, Admin Katalog, Admin Gudang, Admin Chat), skor performa toko.
5. **`search-service`, `recommendation-service`, `campaign-promo-service` (Cluster 2):**
   - Pencarian multi-filter berbasis Elasticsearch, manajemen voucher, diskon, kuota Flash Sale, dan kurasi banner homepage.
6. **`wallet-service` & `escrow-ledger-service` (Cluster 4):**
   - Saldo internal pengguna, koin loyalitas, pembukuan double-entry penuh (debet/kredit), pencairan dana ke rekening bank Mitra (disbursement), dan rekonsiliasi mutasi bank.

### Prioritas Lanjutan (Cluster 6 & 7)
7. **`resolution-service` (Pusat Resolusi — Cluster 6):**
   - Sistem tiket sengketa antara Customer, Mitra, dan CS Agent untuk keputusan refund penuh/sebagian atau rilis dana escrow.
8. **`fraud-risk-service` (Cluster 6):**
   - Scoring risiko real-time saat login, klaim voucher, dan checkout; pembekuan akun/saldo otomatis.
9. **`chat-service`, `review-service`, `notification-service` (Cluster 6):**
   - WebSocket chat Customer-Mitra & CS, rating/ulasan produk, serta pengiriman terpusat Email/SMS/OTP/Push/WhatsApp.
10. **`analytics-ingestion-service` & Observability Stack (Cluster 7):**
    - Pipeline Kafka ke ClickHouse/BigQuery, OpenTelemetry distributed tracing, Prometheus metrics, dan Grafana dashboard.
