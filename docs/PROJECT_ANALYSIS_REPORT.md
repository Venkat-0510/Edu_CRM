# 📊 V-TECH Education CRM - Developer Project Analysis & Audit Report

**Date:** July 27, 2026  
**Target Audience:** Engineering Team / Lead Developers  
**Repository:** `d:\V-TECH_education-crm`  
**Technology Stack:** NestJS 11 (Backend), Next.js 15 & React 19 (Frontend), PostgreSQL 15 & Prisma ORM 6 (Database), Redis 7 & AWS S3 (Infrastructure)

---

## 📌 Executive Summary

A comprehensive architectural, security, database, and code quality audit was performed across the **V-TECH Education CRM** project. 

- **Backend Build & Unit Tests:** ✅ **PASSED** (0 TypeScript errors, 23/23 Jest unit tests passing).
- **Frontend Type Safety:** ❌ **FAILED** (21 TypeScript compilation errors across 6 component files and mock modules).
- **Security & Authorization:** 🔴 **CRITICAL ACTION REQUIRED** (Authentication bypass in `AuthService`, missing `JwtAuthGuard` on core controllers, header spoofing in `branch-scope.decorator.ts`).
- **Data Persistence:** ⚠️ **PARTIAL** (Core organization/user tables present in PostgreSQL; lead records, assignments, and bulk validation operate in volatile Node.js memory).

---

## 1. 🏗️ Architectural Overview & System Design

```
                      ┌───────────────────────────────────────┐
                      │    Next.js 15 App (React 19 + TS)     │
                      └──────────────────┬────────────────────┘
                                         │ REST API (Bearer JWT)
                                         ▼
                      ┌───────────────────────────────────────┐
                      │       NestJS 11 Backend API           │
                      └────┬─────────────┬─────────────┬──────┘
                           │             │             │
              ┌────────────▼──┐   ┌──────▼──────┐  ┌───▼───────────┐
              │ PostgreSQL 15 │   │   Redis 7   │  │ Local/AWS S3  │
              │  (Prisma ORM) │   │ (Caching)   │  │   (Storage)   │
              └───────────────┘   └─────────────┘  └───────────────┘
```

### Module Distribution

- **Backend Modules (`/backend/src/modules`):**
  - `core/auth`: Authentication, JWT issuance, password hashing.
  - `core/branches`: Branch lifecycle management & export endpoints.
  - `core/users`: Employee records, custom permissions, user sessions.
  - `core/permissions`: Dynamic RBAC system modules and permission templates.
  - `core/leads`: Lead intake, assignments, bulk validation, duplicate scanning.
  - `core/website-leads`: External college website lead integration.
  - `core/masters`: System-wide master dropdown options and constants.
  - Infrastructure Services: `DatabaseModule` (Prisma), `StorageModule` (AWS S3 / local), `CacheModule` (Redis).

- **Frontend Structure (`/frontend/src`):**
  - Built with Next.js 15, React 19, Tailwind CSS, Radix UI components, Lucide icons, Framer Motion, and Zustand state stores.
  - Custom role-scoped interfaces for Super Admin, Branch Admin, Telecaller, and Counselor workflows.

---

## 2. 🚨 Security & Authentication Audit (CRITICAL)

> [!CAUTION]
> **CRITICAL SECURITY VULNERABILITIES DETECTED**  
> The backend contains password bypass logic, unauthenticated endpoints, and privilege escalation vulnerabilities that must be remediated prior to production deployment.

### Detailed Security Findings

| Risk Level | Issue | File Location | Vulnerability Description & Risk |
| :--- | :--- | :--- | :--- |
| 🔴 **CRITICAL** | **Authentication Bypass** | `backend/src/modules/core/auth/services/auth.service.ts` (L25-L80) | Line 32 evaluates `pass.length >= 1` as valid password verification. If the email exists in DB, **any password** logs in. If email is absent from DB, lines 43–80 grant a valid session token with a mock user payload for any email. |
| 🔴 **CRITICAL** | **Unprotected Endpoints** | All Controllers | `JwtAuthGuard` is missing on `BranchesController`, `UsersController`, `LeadsController`, `PermissionsController`, and `WebsiteLeadsController`. Any caller can access or mutate data without an Authorization header. |
| 🟠 **HIGH** | **Header Spoofing / Privilege Escalation** | `backend/src/common/decorators/branch-scope.decorator.ts` (L18-L25) | `CurrentBranchScope` falls back to reading untrusted HTTP headers (`x-user-designation`, `x-user-role`). An attacker can send `X-User-Designation: Super Admin` to elevate privileges. |
| 🟠 **HIGH** | **Hardcoded Tokens & URLs** | `backend/src/modules/core/website-leads/website-leads.controller.ts` (L4-L5) | `COLLEGE_WEBSITE_API_URL` hardcodes an external ngrok endpoint and an unencrypted raw JWT string (`view_token=eyJhb...`) directly in source code. |
| 🟠 **HIGH** | **Insecure Hashing & Static Salt** | `backend/src/modules/core/auth/services/auth.service.ts` (L14-L15) | Single-pass HMAC-SHA256 with static string `'vtech_crm_salt_2026'` is used instead of bcrypt/argon2 with salt per user. |
| 🟡 **MEDIUM** | **Wildcard CORS Policy** | `backend/src/main.ts` (L20-L25) | `app.enableCors({ origin: '*' })` allows any third-party domain to initiate cross-origin requests. |
| 🟡 **MEDIUM** | **Public Static Asset Access** | `backend/src/main.ts` (L12-L14) | Static uploads folder `/uploads` is publicly served without authentication or signed URLs. |

---

## 3. 🗄️ Database Schema & Data Persistence Audit

### Database Configuration
- **Database Engine:** PostgreSQL 15
- **ORM:** Prisma Client 6 (`prisma/schema.prisma`)
- **Existing Persisted Entities:** `Organization`, `Branch`, `User`, `UserSession`, `UserActivityLog`, `UserDocument`, `SystemModule`, `Permission`, `PermissionTemplate`.

### Schema & Data Handling Findings

1. **Missing Core Domain Models in Schema:**
   - Key CRM domain entities are **missing from `schema.prisma`**:
     - `Lead`
     - `Student`
     - `Admission`
     - `FeePayment` / `Receipt` / `Installment`
     - `Course` / `Batch`
     - `FollowUp` / `ActivityLog`
2. **Volatile In-Memory Controller State:**
   - In `backend/src/modules/core/leads/leads.controller.ts`:
     ```typescript
     private static assignmentsStore = new Map<string, { assignedTo: string; ... }>();
     private static importedLeadsStore: any[] = [];
     ```
   - **Critical Data Loss Hazard:** All lead assignments, imported leads, and validation records reside in Node process memory and are lost whenever the backend restarts or auto-scales.
3. **Database Architecture Positives:**
   - UUID primary keys using standard `gen_random_uuid()`.
   - Soft-delete strategy using `deletedAt` timestamps across models.
   - Comprehensive indexing on foreign keys (`organizationId`, `branchId`, `permissionTemplateId`).

---

## 4. 🐞 Code Quality & Frontend Build Audit

### A. Frontend Compilation Status (`npx tsc --noEmit`)
Running TypeScript type checking on the frontend yields **21 errors**:

| File Location | Error Code | Root Cause & Remediation |
| :--- | :--- | :--- |
| `frontend/src/components/admin/reports/branch-reports-view.tsx` (L290, L299) | `TS2322` | Passing `isOpen` prop to `ScheduleReportModal` and `ShareReportModal` which do not declare `isOpen` in their prop definitions. Update modal interfaces. |
| `frontend/src/components/finance/collect-fee-modal.tsx` (L130-L132) | `TS2561` | Property `uploadDate` used instead of `uploadedAt` on type `StudentDocument`. Change property key to `uploadedAt`. |
| `frontend/src/components/finance/collect-fee-modal.tsx` (L141) | `TS2353` | Property `ipAddress` specified on `StudentActivityLog` where it is not defined. Remove key or extend interface. |
| `frontend/src/components/leads/add-lead-modal.tsx` (L23, L47) | `TS2353` | `fatherName` specified on `Partial<LeadRecord>`, but `fatherName` is missing from `LeadRecord` definition in `lead-mock.ts`. |
| `frontend/src/components/leads/lead-details-view.tsx` (L77-L397) | `TS2367` | Comparing `status` with literals `"Admission Ready"`, `"Counseling Completed"`, and `"Converted"` which are absent from `LeadRecord['status']` union type. Update `LeadRecord` type definition. |
| `frontend/src/components/users/user-permissions-view.tsx` (L111) | `TS7006` | Lambda expression `.map(w => w[0])` has implicit `any` type on parameter `w`. Annotate type explicitly `(w: string) => w[0]`. |
| `frontend/src/mock/finance-mock.ts` (L291, L331, L335) | `TS2322` | Type `"Course Fee"` assigned to property of type `FeeType`, but `"Course Fee"` is not included in `FeeType` union. Add `"Course Fee"` to `FeeType`. |

### B. Backend Compilation & Test Results
- **TypeScript Type Check:** ✅ **0 Errors**
- **Jest Unit Test Suite:** ✅ **23 / 23 Tests Passed (100%)**
  - `src/modules/core/branches/tests/branches.service.spec.ts` (PASS)
  - `src/modules/core/branches/tests/branches.controller.spec.ts` (PASS)
  - `src/modules/core/permissions/tests/permissions.service.spec.ts` (PASS)

---

## 5. 🐳 Infrastructure & Container Setup

- **Orchestration (`docker-compose.yml`):**
  - PostgreSQL 15 (`crm-postgres` on port `5432`).
  - Redis 7 (`crm-redis` on port `6379`).
- **Resilient Caching (`app.module.ts`):**
  - Redis connection failure automatically falls back to in-memory caching with warning logs (`Failed to connect to Redis, caching will run in-memory`), preventing service outages in developer environments.
- **Deployment Manifests (`/infrastructure`):**
  - Deployment blueprints present for AWS, Docker, Kubernetes, Nginx, and Terraform.

---

## 🛠️ Actionable Developer Remediation Roadmap

```mermaid
flowchart TD
    A[1. Fix Auth Vulnerabilities & Password Verification] --> B[2. Add Global JwtAuthGuard & Secure Branch Decorator]
    B --> C[3. Fix Frontend TypeScript Compilation Errors]
    C --> D[4. Extend Prisma Schema for Leads, Finance & Admissions]
    D --> E[5. Restrict CORS & Move Environment Variables]
```

### Step-by-Step Task List

#### Phase 1: Critical Security Patching
1. **Fix `auth.service.ts` Password Validation:**
   - Remove `pass.length >= 1` and hardcoded static credentials (`Vtech@123`, `admin123`).
   - Replace HMAC with `bcrypt.compare(pass, user.passwordHash)`.
   - Remove fallback user generation for non-existent DB users.
2. **Secure Controllers & Guards:**
   - Register `APP_GUARD` in `app.module.ts` using `JwtAuthGuard`, or annotate controllers with `@UseGuards(JwtAuthGuard)`.
   - Update `branch-scope.decorator.ts` to extract role/branch strictly from authenticated JWT payload (`req.user`) instead of `req.headers`.
3. **Environment & External APIs:**
   - Move `COLLEGE_WEBSITE_API_URL` and JWT token to environment variables (`.env`).
   - Restrict CORS origin in `main.ts` using configured frontend domain.

#### Phase 2: Frontend Compilation & Type Repairs
1. Update `LeadRecord` in `frontend/src/mock/lead-mock.ts` to include missing status values (`"Admission Ready"`, `"Counseling Completed"`, `"Converted"`) and optional fields (`fatherName`, `dateOfBirth`, etc.).
2. Add `"Course Fee"` to `FeeType` union in `frontend/src/mock/finance-mock.ts`.
3. Update `ScheduleReportModalProps` and `ShareReportModalProps` in `schedule-report-modal.tsx` and `share-report-modal.tsx` to include `isOpen?: boolean`.
4. Fix implicit `any` in `user-permissions-view.tsx` (`(w: string) => w[0]`).

#### Phase 3: Database & Domain Model Migration
1. Add models for `Lead`, `Student`, `Admission`, `FeePayment`, `FeeStructure`, `Course`, and `FollowUp` into `backend/prisma/schema.prisma`.
2. Generate and run Prisma migrations (`npx prisma migrate dev`).
3. Refactor `LeadsController` to replace static Maps/arrays with `LeadsRepository` / `PrismaService`.

---

*Report generated automatically for development and engineering management.*
