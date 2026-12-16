# V-TECH Education CRM — Enterprise SaaS Platform

V-TECH Education CRM is a multi-tenant Enterprise SaaS platform designed for educational institutions, training academies, and universities to manage lead lifecycles, admissions, student records, fee collection, telecalling, counseling, and multi-channel communications.

---

## 🏗 Repository Architecture

```text
V-TECH_education-crm/
├── .github/              # CI/CD Workflows & GitHub Actions
├── backend/              # NestJS REST API, Prisma ORM, WebSockets & BullMQ
├── frontend/             # CRM Web App (Next.js 15, React 19, Tailwind CSS)
├── crafzio-admin/        # Standalone CrafZio Platform Admin Console (Next.js 15)
├── database/             # Backup SQLs, Database Schemas, & Global Seeders
├── docs/                 # SRS, PRD, SAD, API, Database & Architecture Docs
├── infrastructure/       # Docker, AWS, Kubernetes, Terraform & Nginx Configs
├── scripts/              # Automated Maintenance, Backup, Database & Deploy Scripts
├── tests/                # System Unit, Integration, E2E & Security Test Suites
├── docker-compose.yml    # Local Multi-Container Services Orchestration
├── .env.example          # Global Environment Variable Blueprint
├── README.md             # Project Documentation & Getting Started Guide
└── LICENSE               # License Information
```

---

## ⚡ Backend Architecture (`backend/`)

Built with **NestJS**, **TypeScript**, **Prisma ORM**, **PostgreSQL**, **Redis**, **BullMQ**, and **Socket.IO**.

```text
backend/src/
├── main.ts               # Application entrypoint & Swagger initialization
├── app.module.ts         # Main NestJS module loading configuration & modules
├── common/               # Shared Guards, Interceptors, Filters & Decorators
├── config/               # App, Database, Redis, JWT & AWS Configurations
├── database/             # Prisma Service & Database Connection Provider
├── cron/                 # Scheduled background jobs & maintenance tasks
├── queues/               # BullMQ async jobs processor
├── storage/              # AWS S3 file upload & signed URL service
├── websocket/            # Real-time WebSocket Gateway
└── modules/
    ├── core/             # Auth, Users, Organizations, Branches, Permissions, Profile
    ├── crm/              # Leads, Lead Entry, Website Leads, Counselor, Telecalling, Meetings
    ├── admissions/       # Admissions processing, Student lifecycle & Documents
    ├── finance/          # Fees, Payments, Receipts, Refunds & Ledger
    ├── masters/          # Master Courses, Batches, Sources, Fee Structures
    ├── communication/    # WhatsApp Business API, SMS, Email & Notifications
    ├── reporting/        # Real-time Dashboard, Analytics & Export Reports
    ├── system/           # Audit Logs, Integrations, System Health & Settings
    └── crafzio/          # Platform Admin super-admin management console
```

---

## 🎨 Frontend Architecture (`frontend/`)

Built with **Next.js 15 (App Router)**, **React 19**, **TypeScript**, **Tailwind CSS**, **shadcn/ui**, **TanStack Query**, and **Zustand**.

```text
frontend/src/
├── app/                  # Next.js App Router (Auth, Dashboard, Lead-entry, Modules)
├── components/           # Core Layout & Shared UI Primitives (ui/, layout/, common/, tables/)
├── modules/              # Domain-Driven Modules with encapsulated components & views
│   ├── auth/             # Authentication & login components
│   ├── dashboard/        # Executive dashboard analytics & metrics
│   ├── leads/            # Lead management, pipeline & conversion views
│   ├── counselor/        # Counseling session management & student interaction
│   ├── followups/        # Automated & manual lead followup tracker
│   ├── admissions/       # Admission workflow & document verification
│   ├── students/         # Student directory, profile & lifecycle workspace
│   ├── finance/          # Fee structure, payment receipts & billing
│   ├── communication/    # WhatsApp Business API, Templates, Broadcasts, Automations & Meetings
│   ├── reports/          # Custom reports generator & exports
│   ├── users/            # User administration & branch management
│   ├── permissions/      # Role-based access control & permission matrix
│   ├── settings/         # Branch & system configuration settings
│   └── masters/          # Course, batch, fee & lead source master data settings
├── contexts/             # Global React Context providers
├── hooks/                # Custom React hooks
├── services/             # API Service Clients (Axios)
├── store/                # Zustand State Stores
├── schemas/              # Zod Validation Schemas
├── types/                # TypeScript Interfaces & Types
├── lib/                  # Shared Utility Libraries
└── mock/                 # Development Mock Data
```

---

## 🛢 Database & Migrations (`backend/prisma/`)

Prisma is the **single source of truth** for database schemas and migrations.

* **Schema**: `backend/prisma/schema.prisma`
* **Seed Script**: `backend/prisma/seed.ts`
* **Migrations**: `backend/prisma/migrations/`

### Database Commands

```bash
# Generate Prisma Client
cd backend
npx prisma generate

# Apply Migrations (Development)
npx prisma migrate dev

# Apply Migrations (Production)
npx prisma migrate deploy

# Run Database Seeder
npx prisma db seed
```

---

## 🚀 Quick Start & Development Setup

### 1. Prerequisites
* Node.js v20+
* PostgreSQL 15+
* Redis 7+

### 2. Environment Setup
Copy env templates:
```bash
cp .env.example .env
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
```

### 3. Install Dependencies & Start Services

#### Backend:
```bash
cd backend
npm install
npx prisma generate
npm run start:dev
```
Backend API will run at `http://localhost:3001` (Swagger Docs at `http://localhost:3001/api/v1/docs`).

#### Frontend (CRM App):
```bash
cd frontend
npm install
npm run dev
```
CRM Web Application will run at `http://localhost:3000`.

#### CrafZio Platform Admin (`crafzio-admin/`):
```bash
cd crafzio-admin
npm install
npm run dev
```
Platform Admin Console will run at `http://localhost:3002`.

---

## 🌐 Production Deployment (Hostinger VPS)

* **CRM App:** `https://crm.crafzio.tech` (PM2 `vtech-crm-frontend` on port `3010`)
* **Platform Admin:** `https://platform.crafzio.tech` (PM2 `crafzio-platform-admin` on port `3012`)
* **Backend API:** `https://crm.crafzio.tech/api/v1` (PM2 `vtech-crm-backend` on port `3011`)
* **Database & Queue:** PostgreSQL + Redis + Nginx Reverse Proxy + Let's Encrypt SSL (`certbot`)

---

## 🐳 Docker Deployment

To run the full stack locally via Docker Compose:

```bash
docker-compose up -d --build
```

---

## 🧪 Testing

```bash
# Backend Unit & Integration Tests
cd backend
npm test

# Backend E2E Tests
npm run test:e2e
```

---

## 🔒 Security & Multi-Tenancy Architecture

* **Multi-Tenant Hierarchy**: Platform -> Organization -> Branch -> Users -> Domain CRM Data.
* **Authentication**: JWT access tokens with Argon2 password hashing.
* **Tenant Isolation**: Every database query scopes access strictly by `organizationId` and `branchId`.
* **RBAC**: Fine-grained role and module permission guards.
