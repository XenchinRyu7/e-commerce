# E-Commerce Microservices Platform (Go + Clean Architecture + Kubernetes)

Blueprint & referensi implementasi platform e-commerce berbasis **Microservices (Go)** dengan **Clean Architecture**, pemisahan **Public vs Internal API Gateway**, **Database-per-Service**, **React + TypeScript (ready for `@etherealui/react`)**, serta konfigurasi **Kubernetes** & **GitLab CI/CD**.

> Dirancang khusus dengan **zero external dependency** di layer Go (menggunakan Go 1.22+ Standard Library) agar mudah diadopsi di lingkungan dengan kebijakan firewall/dependency ketat (seperti perbankan/enterprise).

---

## Struktur Monorepo

```text
e-commerce/
├── apps/
│   └── storefront/                 # Frontend React + TypeScript (ready for Ethereal UI)
├── services/
│   ├── auth-service/               # Cluster 1: Auth, JWT/Token, User & Role
│   ├── product-catalog-service/    # Cluster 2: Master Produk, Stok, Moderasi
│   ├── order-service/              # Cluster 3: Order State Machine & Reservasi Stok
│   ├── public-api-gateway/         # Gateway Eksternal (Buyer & Seller)
│   └── internal-admin-gateway/     # Gateway Internal (Back-Office + Audit Log X-Admin-ID)
├── pkg/                            # Shared Go packages (httputil, middleware)
├── infra/
│   └── postgres/                   # Init script Database-per-Service
├── deploy/
│   └── k8s/                        # Kubernetes manifests (Namespace, Deployment, Service, Ingress)
├── docs/
│   ├── ARCHITECTURE.md             # Penjelasan Clean Architecture & Gateway
│   └── ROADMAP.md                  # Roadmap scaling bertahap (Phase 0 -> Phase 5)
├── docker-compose.yml              # Menjalankan seluruh ekosistem di lokal
├── .gitlab-ci.yml                  # Template GitLab Runner -> Build Docker -> Deploy K8s
└── Makefile                        # Shortcut perintah build/test/run
```

---

## Cara Belajar / Nyontek dari Git History

Project ini dibangun bertahap per **Phase & Micro-Phase**. Kamu bisa melihat urutan pembuatannya dengan:

```bash
git log --oneline --reverse
```

Daftar fase yang sudah diimplementasikan:
1. **Phase 0.1** — Inisialisasi monorepo, dokumentasi arsitektur, dan roadmap scaling
2. **Phase 0.2** — Shared packages (`pkg/httputil`, `pkg/middleware`)
3. **Phase 1.1** — `auth-service` (Clean Architecture + SQL migration + Dockerfile)
4. **Phase 1.2** — `product-catalog-service` (Clean Architecture + moderasi status)
5. **Phase 1.3** — `order-service` (State Machine + integrasi ke catalog service)
6. **Phase 2.1** — `public-api-gateway` (Reverse proxy untuk Buyer/Seller)
7. **Phase 2.2** — `internal-admin-gateway` (RBAC internal + Audit Log `X-Admin-ID`)
8. **Phase 3.1** — `apps/storefront` (React + TS + integrasi siap pakai `@etherealui/react`)
9. **Phase 3.2** — Database init, `docker-compose.yml`, Kubernetes manifests, & `.gitlab-ci.yml`

Lihat detail perubahan tiap commit dengan:
```bash
git show <commit-hash>
```

---

## Cara Menjalankan (Lokal / Cloud)

### Opsi 1: Docker Compose / Podman Compose
```bash
docker compose up --build
```
- Storefront UI: `http://localhost:3000`
- Public API Gateway: `http://localhost:8080`
- Internal Admin Gateway: `http://localhost:8090`

### Opsi 2: Jalankan Go Service Secara Langsung (Go 1.22+)
```bash
# Terminal 1 - Auth Service (:8081)
cd services/auth-service && go run ./cmd/api

# Terminal 2 - Product Catalog Service (:8082)
cd services/product-catalog-service && go run ./cmd/api

# Terminal 3 - Order Service (:8083)
cd services/order-service && go run ./cmd/api

# Terminal 4 - Public API Gateway (:8080)
cd services/public-api-gateway && go run ./cmd/api

# Terminal 5 - Internal Admin Gateway (:8090)
cd services/internal-admin-gateway && go run ./cmd/api
```

---

## Dokumentasi Lanjutan
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — Detail layer Clean Architecture, komunikasi antar service, dan pemisahan gateway.
- [docs/ROADMAP.md](docs/ROADMAP.md) — Roadmap scaling dari MVP (3 service) menuju skala Tokopedia (7 Cluster Domain).
