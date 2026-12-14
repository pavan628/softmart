# SoftMart — B2B SaaS Marketplace for Indian Manufacturing

**Owner:** Datainseek Technologies Pvt. Ltd.  
**Architecture:** pnpm Monorepo · Modular Monolith (NestJS + Prisma + PostgreSQL) · React + TypeScript + Tailwind CSS · Firebase Authentication  
**Cloud Target:** Azure Static Web Apps (Web), Azure App Service (API), Azure Database for PostgreSQL, Azure Blob Storage, Azure Key Vault, OpenTelemetry + Azure Monitor

---

## 1. Business & Architecture Overview

SoftMart is a multi-vendor B2B SaaS marketplace tailored for Indian manufacturing companies across:
- **Manufacturing ERP**
- **Inventory & WMS**
- **HR & Payroll**
- **B2B CRM**
- **Quality Management**
- **Plant Analytics**
- **AI Automation**

### Revenue & Referral Integrity Model
- **15% configurable vendor referral commission** (`DEFAULT_COMMISSION_RATE_BPS = 1500`).
- **Vendor-hosted initial checkout:** Buyers click tracked referral links or request demos; conversions are **never trusted from browser callbacks alone**.
- Verified conversions rely on **HMAC-signed vendor server callbacks**, **idempotency keys**, **reconciliation**, **commission agreements**, **adjustments**, and **refund/reversal tracking** (implemented in Phase 6).
- Strict **RBAC** and **company/vendor tenant isolation** across Customer, Vendor, and Platform Admin portals.

---

## 2. Monorepo Structure

```text
softmart/
├── .github/workflows/ci.yml        # GitHub Actions CI pipeline
├── apps/
│   ├── api/                        # NestJS modular monolith (/api/v1, Swagger /api/docs)
│   │   ├── prisma/                 # PostgreSQL schema, migrations & seed script
│   │   ├── src/
│   │   │   ├── common/             # Guards, decorators, filters, interceptors, DTOs
│   │   │   ├── config/             # Validated environment configuration
│   │   │   ├── database/           # PrismaService & PrismaModule
│   │   │   ├── modules/            # auth, health (+ domain modules in Phases 2–7)
│   │   │   └── telemetry/          # OpenTelemetry + Azure Monitor exporter hook
│   │   └── test/                   # Jest e2e tests
│   └── web/                        # React + Vite + Tailwind CSS SPA
│       └── src/
│           ├── components/         # Reusable design system & responsive layout
│           ├── config/             # Typed frontend environment config
│           ├── features/           # auth (Firebase) & health hooks
│           ├── lib/                # Typed API client with Bearer token support
│           └── pages/              # HomePage & LoginPage (expanded in Phases 3–7)
├── packages/
│   ├── contracts/                  # Shared TypeScript enums, DTOs & API envelopes
│   └── tsconfig/                   # Shared strict TypeScript base configs
├── docker-compose.yml              # Local PostgreSQL 16 service
├── package.json
└── pnpm-workspace.yaml
```

---

## 3. Phased Delivery Plan

1. **Phase 1 — Repository & Infrastructure Foundation (Current):** Monorepo, NestJS + Prisma + PostgreSQL foundation, React + Tailwind shell, Firebase Auth foundation, Docker Compose, shared contracts, `.env.example`, README, and GitHub Actions CI.
2. **Phase 2 — Authentication & Full Database Schema:** Full 21-table normalized PostgreSQL schema, user/company/vendor onboarding endpoints, Firebase token sync, tenant-scoped guards, and comprehensive seed data.
3. **Phase 3 — Public Marketplace:** Homepage, category pages, product catalogue with search/filters/sorting, product details, product comparison, vendor profiles, and demo requests.
4. **Phase 4 — Vendor Portal:** Vendor registration, product & pricing plan management, lead management, subscription reports, and commission reports.
5. **Phase 5 — Customer Portal:** Customer registration, company member management, active subscriptions, demo history, and reviews.
6. **Phase 6 — Referral & Commission Engine:** Referral click tracking, signed vendor conversion webhooks, idempotency, 15% configurable commission calculation, refunds/reversals, and settlement ledgers.
7. **Phase 7 — Admin Portal:** Vendor approval, product approval, settlements, reconciliation, analytics, and audit log viewer.
8. **Phase 8 — QA & Security Hardening:** Tenant-isolation tests, duplicate webhook tests, commission math tests, security audit, and backup/restore verification.
9. **Phase 9 — Azure Deployment:** Azure Static Web Apps, Azure App Service, Azure Database for PostgreSQL, Key Vault, Blob Storage, staging/production GitHub Actions workflows.

---

## 4. Local Development Setup

### Prerequisites
- Node.js `>= 20`
- pnpm `>= 9` (`npm install -g pnpm@10`)
- Docker & Docker Compose (for local PostgreSQL)

### Environment Variables
Copy the example environment files before running:
```bash
cp .env.example .env
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
```

### Exact Commands to Run Locally
```bash
# 1. Install workspace dependencies
pnpm install

# 2. Build shared contracts
pnpm --filter @softmart/contracts build

# 3. Start local PostgreSQL via Docker Compose
pnpm db:up

# 4. Generate Prisma client, apply migrations, and seed categories
pnpm db:generate
pnpm db:migrate:deploy
pnpm db:seed

# 5. Start API (http://localhost:3001/api/v1) and Web (http://localhost:5173)
pnpm dev
```

- **API Health Check:** `http://localhost:3001/api/v1/health`
- **Swagger / OpenAPI Docs:** `http://localhost:3001/api/docs`
- **Frontend App:** `http://localhost:5173`

---

## 5. Implemented API Endpoints (Phases 1–3)

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/health` | Public | Liveness/readiness check for API, PostgreSQL latency, and Firebase Admin status |
| `GET` | `/api/v1/auth/me` | Bearer | Validates token and returns resolved RBAC, tenant context, and onboarding flag |
| `POST` | `/api/v1/auth/sync` | Bearer | Syncs Firebase identity with PostgreSQL `users` and binds pending invites |
| `GET` | `/api/v1/auth/dev-personas` | Public (Dev only) | Lists local dev personas when `NODE_ENV=development` and `ALLOW_DEV_MOCK_AUTH=true` |
| `GET` / `PATCH` | `/api/v1/users/me` | Bearer | Get or update current user profile |
| `GET` | `/api/v1/users` | `PLATFORM_ADMIN` | Paginated, searchable, sortable platform user directory |
| `POST` | `/api/v1/companies` | Bearer | Register buyer manufacturing company and assign `CUSTOMER_ADMIN` |
| `GET` | `/api/v1/companies/my` | Bearer | Get authenticated buyer company |
| `GET` / `PATCH` | `/api/v1/companies/:id` | Tenant / Admin | Tenant-isolated company profile retrieval and updates |
| `GET` / `POST` / `DELETE` | `/api/v1/companies/:id/members` | Tenant / Admin | Company member listing, invites, and removal |
| `POST` | `/api/v1/vendors/register` | Bearer | Register SaaS vendor workspace (`PENDING` approval) and assign `VENDOR_ADMIN` |
| `GET` | `/api/v1/vendors/my` | Bearer | Get authenticated vendor workspace |
| `GET` / `POST` | `/api/v1/vendors/:id/members` | Tenant / Admin | Vendor-isolated team member listing and invites |
| `GET` | `/api/v1/categories` | Public | List active manufacturing categories with published product counts |
| `GET` | `/api/v1/categories/:slug` | Public | Get category details by slug |
| `GET` | `/api/v1/products` | Public | Search, filter, sort, and paginate published products |
| `GET` | `/api/v1/products/compare` | Public | Compare up to 4 published products side-by-side |
| `GET` | `/api/v1/products/:slug` | Public | Full product details (features, INR plans, verified reviews) |
| `GET` | `/api/v1/vendors/public` | Public | List approved vendors |
| `GET` | `/api/v1/vendors/public/:slug` | Public | Public vendor profile with published product portfolio |
| `GET` / `POST` | `/api/v1/demo-requests` | Buyer Company | Submit demo request / list company demo requests (`GET /demo-requests/my`) |
| `GET` | `/api/v1/vendor-portal/dashboard` | Vendor | Aggregated vendor KPIs (products, leads, subscriptions, commissions) |
| `GET` / `POST` / `PATCH` | `/api/v1/vendor-portal/products` | Vendor | Manage vendor products, plans, features, and submit for admin review |
| `GET` / `PATCH` | `/api/v1/vendor-portal/leads` | Vendor | List and update buyer demo request leads |
| `GET` | `/api/v1/vendor-portal/reports/subscriptions` | Vendor | Vendor-scoped active/trial subscription report |
| `GET` | `/api/v1/vendor-portal/reports/commissions` | Vendor | Vendor-scoped commission ledger and agreement rate report |
| `GET` | `/api/v1/customer-portal/dashboard` | Buyer Company | Buyer company KPIs (subscriptions, spend, demos, team, alerts) |
| `GET` | `/api/v1/customer-portal/subscriptions` | Buyer Company | Company-scoped SaaS subscriptions |
| `GET` | `/api/v1/customer-portal/demos` | Buyer Company | Company-scoped demo request history |
| `POST` / `GET` | `/api/v1/reviews` | Buyer Company | Submit/update product review (`POST`) and list company reviews (`GET /reviews/my`) |
| `GET` / `PATCH` / `POST` | `/api/v1/notifications` | Bearer | User notifications, mark read (`PATCH /:id/read`), mark all read (`POST /read-all`) |

---

## 6. Testing & Verification

```bash
# Typecheck across all workspaces
pnpm typecheck

# Run unit tests (contracts, API, web)
pnpm test

# Run API end-to-end tests
pnpm --filter @softmart/api test:e2e

# Production build of all packages
pnpm build
```
