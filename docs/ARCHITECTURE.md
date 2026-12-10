# Arsitektur Sistem & Clean Architecture (Go)

## 1. Dual Gateway Architecture

Jalur masuk trafik dipisahkan menjadi dua gerbang di Kubernetes agar endpoint internal perusahaan tidak pernah terekspos ke internet publik:

```text
[ Buyer / Seller App (React + shadcn/ui) ]
                │
                ▼
     [ Public API Gateway :8080 ]  ──▶ Rate Limit, Auth Check
                │
                ├──▶ auth-service            (:8081) ──▶ auth_db
                ├──▶ product-catalog-service (:8082) ──▶ catalog_db
                └──▶ order-service           (:8083) ──▶ order_db
                ▲
                │
[ Internal Staff / Back-Office ]
                │ (VPN / Zero-Trust Network)
                ▼
   [ Internal Admin Gateway :8090 ] ──▶ RBAC Check + Audit Log (X-Admin-ID)
```

---

## 2. Clean Architecture di Setiap Go Microservice

Setiap service memiliki struktur folder identik agar mudah dipahami dan di-copy-paste saat menambah service baru:

```text
services/<service-name>/
├── cmd/
│   └── api/
│       └── main.go             # Entrypoint: baca ENV, inisialisasi dependency, start HTTP server
├── internal/
│   ├── domain/                 # LAYER 1 (Core): Struct entity, custom error, interface repository
│   │                           # Tidak boleh import library HTTP atau database!
│   ├── usecase/                # LAYER 2 (Business Logic): Aturan bisnis & orkestrasi
│   │                           # Hanya bergantung pada interface di layer domain
│   ├── repository/             # LAYER 3 (Data Access): Implementasi penyimpanan (Memory / PostgreSQL)
│   └── delivery/
│       └── http/               # LAYER 4 (Transport): HTTP Handler, Request/Response DTO, Router
├── migrations/                 # Skema SQL untuk PostgreSQL (Database-per-Service)
├── Dockerfile                  # Multi-stage build (binary Go kecil & aman untuk K8s)
└── go.mod
```

### Aturan Ketergantungan (Dependency Rule)
```text
delivery/http ──▶ usecase ──▶ domain ◀── repository
```
- `domain` tidak bergantung pada layer mana pun.
- `usecase` hanya mengenal interface yang didefinisikan di `domain`.
- Jika suatu hari kamu ingin mengganti database dari in-memory/PostgreSQL ke database lain, cukup buat file baru di `repository/` tanpa menyentuh `domain/` atau `usecase/`.

---

## 3. Database-per-Service

Setiap microservice memiliki database sendiri yang terisolasi:
- `auth-service` → `auth_db`
- `product-catalog-service` → `catalog_db`
- `order-service` → `order_db`

Service **dilarang** melakukan query langsung ke tabel milik service lain. Komunikasi antar service dilakukan lewat HTTP/gRPC API (atau event broker di Phase 4).

---

## 4. Arsitektur Frontend (`apps/storefront`)

Frontend dipisahkan menjadi aplikasi mandiri yang hanya berkomunikasi dengan `public-api-gateway`:

```text
apps/storefront/src/
├── domain/          # TypeScript types/contracts (Product, Order, User)
├── services/        # HTTP API client ke Public API Gateway
├── components/ui/   # UI primitives (siap untuk komponen shadcn/ui)
└── features/        # Fitur terpisah per domain (catalog, orders, auth)
```
