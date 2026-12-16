# V-TECH CRM — MASTER PROJECT MEMORY & ARCHITECTURAL SPECIFICATION
**File:** `memory.md`  
**Project:** V-TECH Education CRM (Enterprise Multi-Tenant SaaS Platform)  
**Maintained By:** CrafZio Core Engineering Team & Antigravity Agent  
**Last Updated:** November 13, 2026  
**System Status:** Production Hardened (Phase 5 Group A Live; WhatsApp WA-01..WA-10 Audit Passed)

---

## TABLE OF CONTENTS
1. [Project Identity & Overview](#1-project-identity--overview)
2. [Multi-Tenant Hierarchy & Tenant Isolation](#2-multi-tenant-hierarchy--tenant-isolation)
3. [Architecture & Technical Stack](#3-architecture--technical-stack)
4. [Database Architecture & Complete Schema Mapping](#4-database-architecture--complete-schema-mapping)
5. [Database Migrations & Evolution History](#5-database-migrations--evolution-history)
6. [Live Database Baseline & Critical Records](#6-live-database-baseline--critical-records)
7. [Authentication, RBAC & Permission Architecture](#7-authentication-rbac--permission-architecture)
8. [Core CRM Modules & Workflows](#8-core-crm-modules--workflows)
   - 8.1 Leads Management & Conversion Wizard
   - 8.2 Telecalling & Follow-up Tracker
   - 8.3 Counseling Module & Workspace
   - 8.4 Admissions & Student Lifecycle
   - 8.5 Document Verification Module
   - 8.6 Finance, Fee Structures & Ledger
   - 8.7 Dynamic Dashboard & User Preferences
   - 8.8 Notification Center & WebSocket Gateway
9. [WhatsApp Module (WA-01 through WA-10) Deep Dive](#9-whatsapp-module-wa-01-through-wa-10-deep-dive)
   - 9.1 Core Meta Graph API v21.0 & Template Engine (WA-01 / WA-03)
   - 9.2 Template Management & Approval Sync (WA-02)
   - 9.3 Inbound Media Streaming & Storage (WA-03 / WA-10)
   - 9.4 2-Way Chat, Receipts & Unread State (WA-04)
   - 9.5 Real-Time WebSockets & Message Ingestion (WA-05)
   - 9.6 Contact Management & Auto Lead Generation (WA-06 / WA-07)
   - 9.7 Opt-Out & DNC Compliance (WA-07)
   - 9.8 Broadcast Queue, Scheduling & Atomic Lock (WA-08)
   - 9.9 Automated CRM Event Triggers (WA-09)
   - 9.10 Security, Fail-Closed Webhooks & Secret Encryption
10. [API Endpoint Directory & Contracts](#10-api-endpoint-directory--contracts)
11. [Frontend Application Structure & Route Hierarchy](#11-frontend-application-structure--route-hierarchy)
12. [Environment Configuration & Secrets Blueprint](#12-environment-configuration--secrets-blueprint)
13. [Production Deployment Runbook & Rollback Procedures](#13-production-deployment-runbook--rollback-procedures)
14. [Defect Log, Patch History & Invariant Rules](#14-defect-log-patch-history--invariant-rules)

---

## 1. PROJECT IDENTITY & OVERVIEW

- **System Name:** V-TECH Education CRM
- **Primary Customer / Institution:** VIDYAVAHINI Group of Institutions (`VG1`)
- **Flagship Operating Branch:** V-TECH SOLUTIONS (`VG3`, Tumkur, Karnataka, India)
- **Product Domain:** Cloud-based, Multi-Tenant Educational Institution Customer Relationship Management (CRM), Enterprise Resource Planning (ERP), and Admissions Engine.
- **Development Partner:** CrafZio Technologies (`crafzio-admin`)
- **System Environments:**
  - **Backend REST API:** `http://localhost:3001` (Base URL prefix: `/api/v1`)
  - **Swagger API Documentation:** `http://localhost:3001/api/v1/docs`
  - **Frontend Next.js Application:** `http://localhost:3000`
  - **Live Database:** PostgreSQL Database `vtech_crm` (`localhost:5432`)
  - **Clone / Staging Database:** PostgreSQL Database `vtech_crm_wa_clone` (`localhost:5432`)
  - **Ngrok Webhook Tunnel:** Exposed for Meta Cloud API webhooks (`NEXT_PUBLIC_NGROK_URL`)

---

## 2. MULTI-TENANT HIERARCHY & TENANT ISOLATION

The CRM strictly implements a hierarchical multi-tenant architecture. Every database query, API controller, and WebSocket gateway strictly scopes records by `organizationId` and `branchId`.

```mermaid
graph TD
    Platform["Platform Level (CrafZio Platform Admin)"]
    Org["Organization Level: VIDYAVAHINI (VG1)"]
    Branch1["Branch 1: VVFGC (VG1) - Tumkur"]
    Branch2["Branch 2: VSFGC (VG2) - Tumkur"]
    Branch3["Branch 3: V-TECH SOLUTIONS (VG3) - Operating Branch"]
    
    Platform --> Org
    Org --> Branch1
    Org --> Branch2
    Org --> Branch3
    
    Branch3 --> Users["Users: Branch Admin, Telecallers, Counselors, Accountants"]
    Branch3 --> Leads["Leads (15 Active Leads)"]
    Branch3 --> Followups["Follow-ups (14 Active Records)"]
    Branch3 --> Counselings["Counseling Sessions (5 Active Records)"]
    Branch3 --> WhatsApp["WhatsApp Integration (WABA 28075390038761079)"]
```

### Hierarchy Breakdown:
1. **Platform (CrafZio Super Admin):**
   - Cross-organization subscription management, platform billing, global audit logs, system health monitoring.
2. **Organization (`organizations` table):**
   - **ID:** `5be7f91b-bed9-41e4-8fac-2c1cbf81d1b3`
   - **Name:** `VIDYAVAHINI `
   - **Code:** `VG1`
   - **Contact:** `vidyavahini@gmail.com` | `9876543210`
3. **Branches (`branches` table):**
   - **Branch 1:** `7f97645c-3139-4f3d-b213-f7d2c4305305` | Code: `VG1` | Name: `VVFGC` | Admin: Chethan S (`vv3225696@gmail.com`)
   - **Branch 2:** `d4c55123-12d7-4823-84a0-62e4aef67a31` | Code: `VG2` | Name: `VSFGC`
   - **Branch 3 (Primary Operating Branch):** `7f258702-b58d-4e7c-b08f-710c359250aa` | Code: `VG3` | Name: `V-TECH SOLUTIONS` | Address: *RD Cross, Eshwar N Makam Building, Ashokanagar, B H Road, Tumkur - 572102* | Phone: `9972448903`
4. **Tenant Isolation Rules (MANDATORY INVARIANTS):**
   - **No Cross-Tenant Fallbacks:** Controller methods MUST NOT fall back to hardcoded organization or branch IDs.
   - **Strict Query Scoping:** Every Prisma read or write MUST include `where: { organizationId, branchId }` (or appropriate user-scoped branch permission checks).
   - **Cross-Tenant Rejection:** Requests attempting to view or alter records belonging to another organization or unauthorized branch MUST throw `404 NotFoundException` or `403 ForbiddenException`.

---

## 3. ARCHITECTURE & TECHNICAL STACK

### 3.1 Backend Stack (`backend/`)
- **Runtime:** Node.js v22.18.0
- **Framework:** NestJS v11.0.0 (Express HTTP Platform)
- **Language:** TypeScript 5.3.3
- **Database ORM:** Prisma ORM 6.0.0 / 6.19.3
- **Primary Database:** PostgreSQL 15+
- **Cache & Key-Value Store:** Redis 7+ via `ioredis` 5.3.2 and `cache-manager` 6.4.3
- **Real-Time WebSockets:** Socket.IO 4.8.4 via `@nestjs/websockets` and `@nestjs/platform-socket.io`
- **Authentication & Security:** `@nestjs/jwt` 11.0.0, `argon2` 0.45.1, `class-validator` 0.14.1, `class-transformer` 0.5.1
- **File & Media Storage:** AWS SDK v3 (`@aws-sdk/client-s3` 3.1146.0, `@aws-sdk/s3-request-presigner` 3.1146.0) + Local Filesystem (`uploads/whatsapp/`)
- **Spreadsheet Processing:** `exceljs` 4.4.0
- **Testing Framework:** Jest 29.7.0, `ts-jest` 29.1.2, Supertest 7.0.0

### 3.2 Frontend Stack (`frontend/`)
- **Framework:** Next.js 15.1.0 (App Router architecture)
- **UI Library:** React 19.0.0
- **Language:** TypeScript 5.3.3
- **Styling:** Tailwind CSS 3.4.1, `postcss`, `autoprefixer`
- **UI Component System:** shadcn/ui primitives, Radix UI dialogs, popovers, select, dropdowns, tabs, tooltips
- **Icons:** `lucide-react`
- **Client State Management:** Zustand 5.0.0
- **Data Fetching & Cache:** TanStack React Query 5.60.0
- **Forms & Validation:** `react-hook-form` 7.53.0 with `zod` 3.23.8
- **Notifications & Toasts:** `sonner` 1.7.0
- **Real-Time Client:** `socket.io-client` 4.8.1

---

## 4. DATABASE ARCHITECTURE & COMPLETE SCHEMA MAPPING

Prisma (`backend/prisma/schema.prisma`) represents the **single source of truth** for database models.

```mermaid
erDiagram
    organizations ||--o{ branches : has
    organizations ||--o{ users : employs
    organizations ||--o{ leads : receives
    organizations ||--o{ whatsapp_templates : owns
    organizations ||--o{ whatsapp_opt_outs : tracks
    branches ||--o{ users : locates
    branches ||--o{ leads : handles
    branches ||--o{ branch_integrations : connects
    branches ||--o{ whatsapp_conversation_states : manages
    leads ||--o{ lead_followups : schedules
    leads ||--o{ counseling_sessions : conducts
    leads ||--o{ lead_timeline_events : logs
    leads ||--o{ lead_occurrences : tracks_interest
    users ||--o{ user_dashboard_preferences : customizes
    users ||--o{ notifications : receives
    broadcast_campaigns ||--o{ broadcast_recipients : targets
```

### 4.1 Master Table Directory

| Table Name | Model Name | Primary Purpose | Key Foreign Keys & Unique Constraints |
| :--- | :--- | :--- | :--- |
| `organizations` | `Organization` | Root tenant entity | Unique `organization_code`. |
| `branches` | `Branch` | Multi-branch office entity | FK: `organization_id` (CASCADE). Unique `(organization_id, branch_code)`. |
| `users` | `User` | CRM user profiles | FK: `organization_id`, `branch_id`, `permission_template_id`. Unique `email`. |
| `permission_templates` | `PermissionTemplate` | RBAC role blueprints | FK: `organization_id`. Unique `(organization_id, name)`. |
| `permissions` | `Permission` | System module permissions | Action-level grants (`leads.create`, `whatsapp.send`, etc.). |
| `leads` | `Lead` | Prospective student records | FK: `organization_id`, `branch_id`, `assigned_user_id`, `assigned_telecaller_id`, `assigned_counselor_id`. Unique `(organization_id, mobile, branch_id)`. |
| `lead_occurrences` | `LeadOccurrence` | Multi-course / multi-event interest | FK: `lead_id` (CASCADE), `organization_id`, `branch_id`. |
| `lead_followups` | `LeadFollowup` | Telecaller / Counselor follow-ups | FK: `lead_id` (CASCADE), `organization_id`, `branch_id`, `assigned_user_id`, `created_by`. |
| `counseling_sessions`| `CounselingSession` | Counselor interaction sessions | FK: `lead_id` (CASCADE), `organization_id`, `branch_id`, `counselor_id`, `created_by`. |
| `lead_timeline_events`| `LeadTimelineEvent` | Immutable lead audit timeline | FK: `lead_id` (CASCADE), `organization_id`, `branch_id`, `created_by`. |
| `lead_sources` | `LeadSource` | Master list of inquiry channels | FK: `organization_id`. |
| `master_records` | `MasterRecord` | Courses, batches, fee categories | FK: `organization_id`, `branch_id`. |
| `notifications` | `Notification` | In-app user notifications | FK: `user_id` (CASCADE). Indexed on `(user_id, is_read)`. |
| `user_dashboard_preferences` | `UserDashboardPreference` | Custom dashboard widget order | FK: `user_id` (CASCADE). Unique `user_id`. |
| `branch_integrations` | `BranchIntegration` | WhatsApp / SMS / Email API credentials | FK: `branch_id` (CASCADE), `organization_id`. Encrypted secrets. |
| `whatsapp_messages` | `WhatsAppMessage` | Inbound / Outbound WhatsApp chats | FK: `organization_id`, `branch_id`. Unique `meta_message_id`. |
| `whatsapp_templates`| `WhatsAppTemplate` | Approved Meta template catalog | FK: `organization_id`, `branch_id`. Unique `(organization_id, name, language)`. |
| `whatsapp_conversation_states` | `WhatsAppConversationState` | Chat unread counters & status | FK: `organization_id`, `branch_id`. Unique `(branch_id, phone_number)`. |
| `whatsapp_opt_outs` | `WhatsAppOptOut` | DNC / STOP compliance records | FK: `organization_id` (CASCADE). Unique `(organization_id, phone_number)`. |
| `broadcast_campaigns` | `BroadcastCampaign` | Bulk WhatsApp marketing batches | FK: `organization_id`, `branch_id`, `created_by_id`. |
| `broadcast_recipients`| `BroadcastRecipient` | Per-recipient campaign dispatch | FK: `campaign_id` (CASCADE). Indexed on `(campaign_id, status)`. |

---

## 5. DATABASE MIGRATIONS & EVOLUTION HISTORY

Every database alteration is tracked in `backend/prisma/migrations/`:

| Migration Directory | Applied Date | Primary Scope & Changes |
| :--- | :---: | :--- |
| `20260717045309_init` | 17-07-2026 | Initial baseline schema: `organizations`, `branches`, `users`, `permissions`, `leads`, `admissions`, `students`, `finance`, `masters`. |
| `20260717055341_add_user` | 17-07-2026 | Added user profile fields: `employee_code`, `designation`, `institution_name`, `joining_date`, `profile_photo`. |
| `20260717070711_add_missing_branch_fields` | 17-07-2026 | Added branch contact details: `address_line1`, `address_line2`, `city`, `state`, `pincode`, `manager_name`, `manager_mobile`. |
| `20260717074443_add_branch_settings_json` | 17-07-2026 | Added `settings JSONB` column to `branches` for arbitrary configuration. |
| `20261024094200_add_broadcast_module` | 24-10-2026 | Introduced WhatsApp broadcast tables: `broadcast_campaigns` and `broadcast_recipients`. |
| `20261111121500_add_dynamic_dashboard_preferences` | 11-11-2026 | Introduced `user_dashboard_preferences` table with `layout JSONB` and `default_date_range VARCHAR(50)`. |
| `20261111160000_add_group_a_crm_persistence` | 11-11-2026 | Phase 5 Group A Additive Migration: Added `assigned_telecaller_id`, `assigned_counselor_id` to `leads`; created `lead_followups`, `counseling_sessions`, and `lead_timeline_events`. |
| `20261112_whatsapp_roadmap_additive` | 12-11-2026 | WhatsApp WA-01..WA-10 Additive Migration: Added 12 media/delivery columns to `whatsapp_messages`, `scheduled_at` to `broadcast_campaigns`, and created `whatsapp_templates`, `whatsapp_conversation_states`, and `whatsapp_opt_outs`. |

---

## 6. LIVE DATABASE BASELINE & CRITICAL RECORDS

The live production database `vtech_crm` is preserved with extreme care. The authoritative baseline is verified:

### 6.1 Database Record Counts

```text
==================================================
V-TECH CRM LIVE DATABASE BASELINE (vtech_crm)
==================================================
leads:                      15 records (5 assigned, 10 unassigned)
lead_followups:             14 records
counseling_sessions:        5 records
lead_timeline_events:       25 records
notifications:              113 records (Cleaned of 4 E2E test records)
whatsapp_messages:          111 records
branch_integrations:        1 record (VG3 Meta Cloud API)
broadcast_campaigns:        2 records ("test" and "fee" - both COMPLETED)
organizations:              1 record (VIDYAVAHINI)
branches:                   3 records (VVFGC, VSFGC, V-TECH SOLUTIONS)
users:                      7 active accounts
==================================================
```

### 6.2 Authoritative 15 Leads Directory

| Lead ID | Lead Number | Student Full Name | Mobile | Status | Assigned Telecaller | Assigned Counselor | Primary Owner |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| `d827f294-4629-48ec-a1f9-c7bc41e6d853` | `LEAD-BULK-5585` | Meera Nair | `9123456780` | Admission Ready | **vishnu** | **Ram** | Ram |
| `9b93dc31-8b5e-42a3-adbb-18523767fead` | `LEAD-BULK-7107` | Rohan Deshmukh | `9822334455` | Admission Ready | **vishnu** | **Ram** | Ram |
| `b8ea55bd-8c27-4db1-9a67-cb657f1e5baa` | `LEAD-BULK-1208` | Ananya Rao *(Record A)* | `9845012345` | Admission Ready | **vishnu** | **Ram** | Ram |
| `6311fd96-8df2-443a-8106-36ce6d516043` | `LEAD-1001` | Kavya Ramesh | `9845123999` | Admission Ready | **arun** | **Ram** | Ram |
| `886b960a-8d4e-425a-bda7-f40382d30fc8` | `LEAD-BULK-3283` | Aarav Sharma | `9876543210` | Admission Ready | **arun** | **Ram** | Ram |
| `cd1166ec-eeb9-4d8b-b537-f29455295bc2` | `LEAD-BULK-8528` | Arjun Reddy | `9611123456` | Open | *Unassigned* | *Unassigned* | *Unassigned* |
| `6020b467-3317-46d9-9522-cc0cf7b02c1f` | `LEAD-BULK-4798` | Divya Hegde | `9738123456` | Open | *Unassigned* | *Unassigned* | *Unassigned* |
| `c6c82613-0ca4-4a77-a884-01f6ae0c1aa7` | `LEAD-BULK-2113` | Nikhil Jain | `9886123456` | Open | *Unassigned* | *Unassigned* | *Unassigned* |
| `f95d474d-3464-411a-b0f1-c29a30e07ac3` | `LEAD-BULK-2922` | Pooja Menon | `9591023456` | Open | *Unassigned* | *Unassigned* | *Unassigned* |
| `7060e0b9-492b-4c33-8430-d5c5f6ac203b` | `LEAD-BULK-7221` | Sanjay Kulkarni | `9844023456` | Open | *Unassigned* | *Unassigned* | *Unassigned* |
| `6a2ba742-b757-4899-8576-a5cc35c02fc4` | `LEAD-BULK-2333` | Karthik Shetty | `9900123456` | Open | *Unassigned* | *Unassigned* | *Unassigned* |
| `a5cdc9e7-09e1-4649-a1a3-071ec45a0902` | `LEAD-BULK-2573` | Priya Kumar | `9742012345` | Open | *Unassigned* | *Unassigned* | *Unassigned* |
| `bb56797a-d15e-4eea-82b3-7258912024e1` | `LEAD-BULK-1023` | Rahul Gowda | `9845123456` | Open | *Unassigned* | *Unassigned* | *Unassigned* |
| `de2d6ff1-b836-40a8-9f38-917861fd8a83` | `LEAD-BULK-7299` | Sneha Patil | `9986012345` | Open | *Unassigned* | *Unassigned* | *Unassigned* |
| `c9baf959-9c44-4a36-acc2-5ae96a57e907` | `LEAD-WA-6807` | sangameshunibavi | `919945458757` | Open | *Unassigned* | *Unassigned* | *Unassigned* |

> [!IMPORTANT]
> **Preservation Invariant 1 (Ananya Rao Records):** There are two Ananya Rao records in the historical system (`LEAD-BULK-1208` in PostgreSQL and `LEAD-1016` in cache/legacy tracking). Both records MUST remain strictly independent. Never merge, overwrite, delete, or link either record based on mobile number alone.
>
> **Preservation Invariant 2 (Meera Nair Assignment):** For Meera Nair (`LEAD-BULK-5585`), Vishnu is retained as assigned Telecaller and Ram is retained as Counselor.
>
> **Preservation Invariant 3 (WhatsApp Inbound Lead):** `LEAD-WA-6807` (`sangameshunibavi`, `+919945458757`) is a legitimate WhatsApp inbound lead created via live webhook and must never be deleted as test data.

---

## 7. AUTHENTICATION, RBAC & PERMISSION ARCHITECTURE

### 7.1 Authoritative User Roster

| User ID | Email | Name | Designation | Permission Template | Branch Scope |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `bdd45984-554c-417d-92db-c1914ecf1f71` | `admin@vg.com` | PRADEEP Admin | Super Admin | Branch Admin | Organization-Wide (`VIDYAVAHINI`) |
| `02c46c53-7a1b-46a6-85b3-c2087d604108` | `prem@gmail.com` | prem | Branch Admin | Branch Admin | `VG3` (`V-TECH SOLUTIONS`) |
| `e15283fa-a7d2-41ce-b6ad-65022ed16aa8` | `arun@gmail.com` | arun naik | Telecaller | Telecaller | `VG3` (`V-TECH SOLUTIONS`) |
| `efe4641e-f0ad-438b-b0ff-44607b32bd58` | `vishnu@gmail.com`| vishnu p | Telecaller | Telecaller | `VG3` (`V-TECH SOLUTIONS`) |
| `ca1ae14b-3958-497f-aa67-3d0f342840db` | `ram@gmail.com` | Ram s | Counselor | Counselor | `VG3` (`V-TECH SOLUTIONS`) |
| `30d31abc-ec21-408d-a3bc-54f6ab432428` | `mmm@gmail.com` | mmm n | Accountant | accountantt | `VG3` (`V-TECH SOLUTIONS`) |
| `e256c24d-d72a-4416-a169-bc5861dfc89e` | `vv3225696@gmail.com`| Chethan S | Branch Admin | Branch Admin | `VG1` (`VVFGC`) |

### 7.2 Permission Architecture & Action Matrix
Permissions in V-TECH CRM are granular action keys evaluated by `PermissionsGuard` and `@RequirePermissions()` decorators:

- **Lead Actions:** `leads.view`, `leads.create`, `leads.edit`, `leads.delete`, `leads.assign`, `leads.export`, `leads.bulk_import`.
- **Follow-up Actions:** `followups.view`, `followups.create`, `followups.edit`, `followups.reschedule`, `followups.complete`.
- **Counseling Actions:** `counseling.view`, `counseling.schedule`, `counseling.reschedule`, `counseling.complete`, `counseling.cancel`.
- **Admission Actions:** `admissions.view`, `admissions.create`, `admissions.verify`, `admissions.approve`, `admissions.reject`.
- **Student Actions:** `students.view`, `students.edit`, `students.export`.
- **Finance Actions:** `finance.view`, `finance.collect_fee`, `finance.issue_receipt`, `finance.discount`, `finance.refund`.
- **Communication Actions:** `whatsapp.view`, `whatsapp.send`, `whatsapp.templates`, `whatsapp.broadcast`.
- **Dashboard & Reporting:** `dashboard.view`, `dashboard.branch_stats`, `reports.view`, `reports.export`.

---

## 8. CORE CRM MODULES & WORKFLOWS

### 8.1 Leads Management & Conversion Wizard
- **Inquiry Ingestion:** Single manual entry (`/lead-entry/single`), bulk Excel file upload (`/lead-entry/bulk`), website webhook (`POST /leads/webhook`), and inbound WhatsApp webhook (`POST /whatsapp/webhook`).
- **Occurrence Model (`lead_occurrences`):** When a prospective student inquires about multiple courses or attends multiple campus drives, separate `lead_occurrences` are linked to the primary `Lead` record, preventing fragmented duplicate student entries.
- **Lead Conversion Wizard:** Provides a multi-step stepper allowing telecallers to update student details, schedule follow-ups, or transition the lead to counseling without creating duplicate follow-up records.

### 8.2 Telecalling & Follow-up Tracker
- **Status Lifecycle:** `PENDING` -> `COMPLETED` (or `RESCHEDULED`, `CANCELLED`, `MISSED`).
- **Reschedule Modal:** Implemented in `frontend/src/modules/followups/components/reschedule-modal.tsx`. Supports date parsing (`YYYY-MM-DD` and `DD-MM-YYYY`), time interval slots, reason logging, and triggers real-time events (`followups_updated`, `leads_updated`).
- **Counselor Handoff:** Telecallers can schedule a direct counseling session from `CompleteFollowupModal`. An authorized counselor endpoint (`GET /users/counselors`) loads valid branch counselors without requiring elevated `users.view` permissions.

### 8.3 Counseling Module & Workspace
- **Counselor Dashboard (`/modules/counsilor/dashboard`):** Features personalized metric cards (Today's Counseling, Pending Sessions, Completed Sessions) and the counseling workspace.
- **Workflow State Machine:**
  - `SCHEDULED`: Scheduled by Telecaller or Admin with scheduled date/time and mode (In-Person / Online).
  - `RESCHEDULED`: Date/time updated with mandatory reason.
  - `CANCELLED`: Cancelled with reason; timeline event recorded; student released.
  - `COMPLETED`: Summary notes, course recommendation, and eligibility flag submitted. Lead status updates to `Admission Ready`.
- **Single-Action Guarantee:** Verified that scheduling or completing counseling produces exactly one database session record.

### 8.4 Admissions & Student Lifecycle
- **Conversion from Lead to Admission:** When a lead achieves `Admission Ready`, counselors or admission executives trigger admission creation.
- **Admission Numbering Convention:** Formatted as `ADM-{YYYY}-{SEQUENCE}` (e.g., `ADM-2026-1001`).
- **Student Profile Creation:** Upon admission approval and initial fee payment, a permanent record is generated in `students` with registration number `STU-{YYYY}-{BRANCH}-{ID}`.

### 8.5 Document Verification Module
- **Storage:** Documents uploaded to AWS S3 or persistent local storage.
- **Verification States:** `PENDING` -> `VERIFIED` or `REJECTED` (with rejection feedback).
- **Supported Documents:** 10th Marks Card, 12th / PUC Marks Card, Transfer Certificate, Migration Certificate, Aadhar Card, Caste / Income Certificate, Passport Photos.

### 8.6 Finance, Fee Structures & Ledger
- **Course Fee Packages:** Master fee configuration combining tuition, laboratory, library, examination, and uniform fees.
- **Installment Management:** Flexible installment schedules with due dates and late fee thresholds.
- **Receipt Generation:** Generates automated printable fee receipts with serial number `REC-{YYYY}-{SEQ}` and digital signatures.

### 8.7 Dynamic Dashboard & User Preferences
- **Architecture:** User preferences stored in `user_dashboard_preferences` with `layout JSONB` and `default_date_range`.
- **RBAC Security Guard:** `GET /dashboard/stats` and `GET /dashboard/branch-stats` are restricted to `SUPER_ADMIN` and `BRANCH_ADMIN`. Telecallers and Counselors query only their own assigned records, preventing unauthorized branch-wide visibility.
- **Quick Actions Clean-up:** The redundant "Quick Actions" container was removed from Counselor and Telecaller dashboards per user request.

### 8.8 Notification Center & WebSocket Gateway
- **Notification Gateway (`NotificationGateway`):** Handles bidirectional WebSocket communication on `/notifications`.
- **Tenant Rooms:** Clients authenticate via JWT and are automatically joined to server-controlled rooms: `user:${userId}`, `org:${orgId}`, and `branch:${branchId}`.
- **Event Catalog:**
  - `lead:assigned`: Sent to telecaller upon lead assignment.
  - `counseling:scheduled`: Sent to counselor when telecaller books a session.
  - `followup:due`: Scheduled reminder for upcoming calls.
  - `whatsapp:message_received`: Real-time push for incoming customer chats.

---

## 9. WHATSAPP MODULE (WA-01 THROUGH WA-10) DEEP DIVE

The WhatsApp module provides an enterprise integration with Meta Cloud API (Graph API v21.0), engineered across 10 progressive development phases:

```mermaid
flowchart LR
    Meta["Meta Cloud API (v21.0)"] <-->|Webhook / Messages| Backend["WhatsApp Service & Webhook Controller"]
    Backend <-->|AES-256-GCM / SQL| Postgres["PostgreSQL (vtech_crm)"]
    Backend <-->|Media Upload / Download| S3["AWS S3 / uploads/whatsapp"]
    Backend <-->|Socket.IO| Frontend["Frontend WhatsApp Chat & Broadcast"]
```

### 9.1 Core Meta Graph API v21.0 & Template Engine (WA-01 / WA-03)
- **True Meta JSON Payload:** `sendTemplateMessage()` constructs genuine Meta template JSON payloads:
  ```json
  {
    "messaging_product": "whatsapp",
    "recipient_type": "individual",
    "to": "919876543210",
    "type": "template",
    "template": {
      "name": "welcome_orientation",
      "language": { "code": "en" },
      "components": [
        {
          "type": "body",
          "parameters": [
            { "type": "text", "text": "Arun" },
            { "type": "text", "text": "Computer Science" }
          ]
        }
      ]
    }
  }
  ```
- **Local Text Substitution Eliminated:** Previous faulty behavior that replaced variables locally and dispatched plain text was eliminated.

### 9.2 Template Management & Approval Sync (WA-02)
- **Table:** `whatsapp_templates` with unique index on `(organization_id, name, language)`.
- **Sync Engine:** `syncTemplatesFromMeta()` fetches live template statuses (`APPROVED`, `PENDING`, `REJECTED`) and components directly from Meta Graph API.
- **Backfill Script:** `backend/scripts/backfill-whatsapp-templates.ts` seeds 13 pre-approved templates into the database.

### 9.3 Inbound Media Streaming & Storage (WA-03 / WA-10)
- **Media Download Flow:**
  1. Webhook receives media payload containing `media_id`.
  2. `downloadMediaFromMeta()` requests temporary CDN URL from `GET /v21.0/{mediaId}`.
  3. Stream downloaded into `uploads/whatsapp/{orgId}/{branchId}/{filename}` or uploaded to AWS S3 (`vtech-crm-whatsapp-media`).
  4. MIME types resolved to valid extensions (`.jpg`, `.png`, `.pdf`, `.ogg`, `.mp4`).
- **Frontend Media Player:** Lightbox zoom/rotation for images, HTML5 audio waveforms for voice notes, and PDF viewer cards.

### 9.4 2-Way Chat, Receipts & Unread State (WA-04)
- **Table:** `whatsapp_conversation_states` stores `last_read_at`, `unread_count`, `is_muted`, `is_blocked`.
- **Receipts:** Real Meta delivery receipts update `delivery_status` to `SENT`, `DELIVERED`, or `READ` with corresponding timestamps.
- **Elimination of Fake Timers:** Client-side 15-second simulation timer was permanently removed; status reflects genuine database state.

### 9.5 Real-Time WebSockets & Message Ingestion (WA-05)
- Inbound messages broadcast to `branch:${branchId}` and `org:${orgId}` WebSocket rooms.
- Lead association and chat list updates occur in real-time without page refreshes.

### 9.6 Contact Management & Auto Lead Generation (WA-06 / WA-07)
- **Auto-Lead Creation:** When an inbound message arrives from an unknown phone number:
  1. Searches `leads` for matching `mobile`.
  2. If not found, automatically creates a new `Lead` with `source: 'WhatsApp Inbound'` and status `Open`.
  3. Records initial `LeadTimelineEvent`.

### 9.7 Opt-Out & DNC Compliance (WA-07)
- **Table:** `whatsapp_opt_outs` with unique constraint `(organization_id, phone_number)`.
- **Keyword Trigger:** Inbound messages matching `"STOP"`, `"UNSUBSCRIBE"`, or `"CANCEL"` automatically insert a record into `whatsapp_opt_outs`.
- **Campaign Gate:** Broadcast audience builder (`BroadcastAudienceService`) automatically strips opted-out numbers prior to campaign queueing.

### 9.8 Broadcast Queue, Scheduling & Atomic Lock (WA-08)
- **Scheduled Broadcasts:** `broadcast_campaigns.scheduled_at` column enables future execution.
- **Atomic Worker Lock:** To eliminate duplicate message dispatches across concurrent workers or multiple server pods:
  ```typescript
  const claim = await this.prisma.broadcastRecipient.updateMany({
    where: { id: recipient.id, status: 'QUEUED' },
    data: { status: 'SUBMITTED', submittedAt: new Date() },
  });
  if (claim.count === 0) continue; // Another worker claimed this recipient; skip immediately.
  ```
- **Crash Recovery:** `BroadcastQueueService.onModuleInit()` automatically recovers interrupted campaigns upon backend restart by resetting unconfirmed `SUBMITTED` recipients back to `QUEUED`.

### 9.9 Automated CRM Event Triggers (WA-09)
- Automated transactional WhatsApp dispatches wired to CRM events:
  - Lead Assigned -> Notification to student with telecaller name.
  - Follow-up Rescheduled -> SMS/WhatsApp date/time confirmation.
  - Counseling Booked -> Campus location & timing details.
  - Admission Fee Paid -> Payment receipt link.

### 9.10 Security, Fail-Closed Webhooks & Secret Encryption
- **AES-256-GCM:** 256-bit key from `WHATSAPP_ENCRYPTION_KEY`. Wire format: `enc:v1:<iv_12bytes_hex>:<tag_16bytes_hex>:<ciphertext_hex>`.
- **Fail-Closed Webhook Verification:**
  - Header: `X-Hub-Signature-256`.
  - Signature computed via HMAC-SHA256 from `req.rawBody` using decrypted `appSecret`.
  - Compared using constant-time `timingSafeEqualStrings()`.
  - If signature is missing, invalid, or no integration matches in production, throws `401 UnauthorizedException`.

---

## 10. API ENDPOINT DIRECTORY & CONTRACTS

### Authentication & Core
- `POST /api/v1/auth/login`: Email/password login -> JWT token.
- `GET /api/v1/auth/me`: Current authenticated user profile & permissions.
- `GET /api/v1/users/counselors`: Authorized branch counselors list.

### Leads & CRM Workflows
- `GET /api/v1/leads`: Paginated lead directory with filters.
- `POST /api/v1/leads`: Create single lead.
- `POST /api/v1/leads/bulk-import`: Excel bulk upload.
- `PUT /api/v1/leads/:id`: Update lead details.
- `POST /api/v1/leads/:id/timeline`: Add manual timeline note.
- `GET /api/v1/followups`: Follow-up directory.
- `POST /api/v1/followups`: Create single follow-up.
- `POST /api/v1/followups/:id/reschedule`: Reschedule follow-up date/time.
- `POST /api/v1/followups/:id/complete`: Complete follow-up (optional counseling handoff).
- `GET /api/v1/counseling`: Counseling sessions list.
- `POST /api/v1/counseling`: Schedule counseling session.
- `POST /api/v1/counseling/:id/reschedule`: Reschedule session.
- `POST /api/v1/counseling/:id/cancel`: Cancel session with reason.
- `POST /api/v1/counseling/:id/complete`: Complete counseling session.

### Dashboard & Analytics
- `GET /api/v1/dashboard/stats`: Role-scoped KPI metrics.
- `GET /api/v1/dashboard/branch-stats`: Admin branch-wide analytics.
- `GET /api/v1/dashboard/preferences`: User dashboard layout preferences.
- `PUT /api/v1/dashboard/preferences`: Save layout preferences.

### WhatsApp & Broadcast
- `GET /api/v1/communication/whatsapp/integration`: Branch integration status & masked secrets.
- `POST /api/v1/communication/whatsapp/integration`: Save/update Meta API credentials.
- `GET /api/v1/communication/whatsapp/templates`: Query template catalog.
- `POST /api/v1/communication/whatsapp/templates`: Create & submit Meta template.
- `POST /api/v1/communication/whatsapp/templates/sync`: Sync templates from Meta.
- `GET /api/v1/communication/whatsapp/chats`: Active chat threads.
- `GET /api/v1/communication/whatsapp/history/:phone`: Message history for thread.
- `POST /api/v1/communication/whatsapp/send`: Outbound freeform text/media message.
- `POST /api/v1/communication/whatsapp/send-template`: Outbound approved template message.
- `POST /api/v1/communication/whatsapp/chats/:phone/read`: Mark conversation as read.
- `GET /api/v1/communication/whatsapp/webhook`: Meta Webhook verification (GET challenge).
- `POST /api/v1/communication/whatsapp/webhook`: Meta Webhook payload ingestion (POST HMAC).
- `GET /api/v1/communication/broadcast/campaigns`: Broadcast campaign list.
- `POST /api/v1/communication/broadcast/campaigns`: Create & queue broadcast campaign.
- `POST /api/v1/communication/broadcast/campaigns/:id/launch`: Launch campaign execution.
- `POST /api/v1/communication/broadcast/campaigns/:id/cancel`: Cancel running campaign.

---

## 11. FRONTEND APPLICATION STRUCTURE & ROUTE HIERARCHY

```text
frontend/src/
├── app/                                # Next.js 15 App Router Entry Points
│   ├── login/page.tsx                  # User authentication login view
│   ├── lead-entry/                     # Dedicated kiosk lead entry portal
│   │   ├── single/page.tsx             # Single inquiry entry
│   │   └── bulk/page.tsx               # Bulk spreadsheet lead import
│   ├── crafzio-admin/                  # Platform super admin portal
│   └── modules/                        # Protected CRM module views
│       ├── admin/                      # Branch Admin workspace (leads, users, admissions)
│       ├── telecaller/                 # Telecaller workspace (leads, followups)
│       ├── counsilor/                  # Counselor workspace (dashboard, counseling)
│       └── accountant/                 # Finance & accounting workspace
├── modules/                            # Encapsulated Business Components
│   ├── auth/                           # Login form, session validation
│   ├── leads/                          # LeadTable, LeadDetailModal, StepperWizard
│   ├── followups/                      # FollowupTable, RescheduleModal, CompleteModal
│   ├── counselor/                      # CounselingWorkspace, ScheduleModal, CancelModal
│   ├── communication/                  # WhatsAppChatView, TemplateModal, BroadcastView
│   ├── dashboard/                      # DynamicDashboard, MetricCards, WidgetReorder
│   ├── permissions/                    # RoleMatrix, PermissionTemplates, AuditLogs
│   └── finance/                        # FeeReceiptModal, PaymentLedger, CollectFee
├── contexts/                           # AuthContext, NotificationContext, SocketContext
├── lib/                                # API clients, formatters, clearLegacyStorage
└── types/                              # TypeScript domain interfaces
```

---

## 12. ENVIRONMENT CONFIGURATION & SECRETS BLUEPRINT

### Backend Configuration (`backend/.env`)

```ini
# Core Application
PORT=3001
NODE_ENV=development

# Database Connection (PostgreSQL)
DATABASE_URL="postgresql://postgres:Venkat@2005@localhost:5432/vtech_crm?schema=public"

# Authentication & Tokens
JWT_SECRET=your_jwt_secret
JWT_EXPIRATION=1d

# Redis In-Memory Cache
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
REDIS_TTL=3600

# AWS S3 Durable Storage
AWS_ACCESS_KEY_ID=your_aws_access_key_id
AWS_SECRET_ACCESS_KEY=your_aws_secret_access_key
AWS_REGION=us-east-1
AWS_S3_BUCKET=vtech-crm-whatsapp-media

# WhatsApp & Cryptographic Security
WHATSAPP_ENCRYPTION_KEY=your_64_char_hex_encryption_key
WHATSAPP_ENFORCE_WEBHOOK_SIGNATURE=false   # Set to 'true' in production after Meta App Secret setup
```

### Frontend Configuration (`frontend/.env.local`)

```ini
NEXT_PUBLIC_API_URL=http://localhost:3001/api/v1
NEXT_PUBLIC_NGROK_URL=https://31ae-2401-4900-c8f1-cbb-e46c-99b3-f0af-82ce.ngrok-free.app
```

---

## 13. PRODUCTION DEPLOYMENT RUNBOOK & ROLLBACK PROCEDURES

### 13.1 Pre-Deployment Safety Checklist
1. Re-verify live database counts (`vtech_crm`): 15 leads, 111 messages, 1 branch integration, 2 campaigns.
2. Generate PostgreSQL compressed full dump:
   ```bash
   pg_dump -h localhost -U postgres -d vtech_crm -Fc -f backups/vtech_crm_pre_rollout.dump
   ```
3. Record SHA-256 checksum of backup dump.

### 13.2 Deployment Sequence
1. **Apply Additive Prisma Migration:**
   ```bash
   cd backend
   npx prisma migrate deploy
   ```
2. **Execute Idempotent Credential Encryption Backfill:**
   ```bash
   cd backend
   npx ts-node scripts/backfill-encrypt-whatsapp-secrets.ts
   ```
3. **Execute WhatsApp Template Backfill:**
   ```bash
   cd backend
   npx ts-node scripts/backfill-whatsapp-templates.ts
   ```
4. **Compile Production Builds:**
   ```bash
   cd backend && npm run build
   cd frontend && npm run build
   ```
5. **Switch Environment Configuration:**
   - In `backend/.env`: Set `WHATSAPP_ENFORCE_WEBHOOK_SIGNATURE=true`.
6. **Restart Application Services:**
   ```bash
   pm2 restart vtech-crm-backend vtech-crm-frontend
   ```

### 13.3 Rollback Plan
- **Additive Nature:** The migration is 100% additive (`IF NOT EXISTS`). No destructive schema rollback is needed if rolling back code binaries.
- **Full Database Restore (If Required):**
  ```bash
  pg_restore -h localhost -U postgres -d vtech_crm --clean --if-exists backups/vtech_crm_pre_rollout.dump
  ```

---

## 14. DEFECT LOG, PATCH HISTORY & INVARIANT RULES

### 14.1 Historical Defect Log & Resolutions

| Issue ID | Defect Description | Root Cause | Permanent Resolution |
| :--- | :--- | :--- | :--- |
| **BUG-01** | Duplicate Follow-ups on Lead Conversion | Stepper modal and `PUT /leads/:id` both created records independently. | Separated lead conversion updates from follow-up creation; single transaction guarantee. |
| **BUG-02** | Telecaller Counselor Assignment Permission Error | `CompleteFollowupModal` required `users.view` permission to list counselors. | Created dedicated `GET /users/counselors` endpoint accessible to Telecaller role. |
| **BUG-03** | Counseling Modal Missing Action Controls | Schedule, Reschedule, and Cancel controls absent in UI. | Implemented dedicated modals with validation in `CounselingWorkspace`. |
| **BUG-04** | Invalid UUID Crash in `triggerLeadAssignmentNotifications` | `leadNumber` passed directly to Prisma UUID query instead of `id`. | Added UUID format validation and lead ID resolution before querying notifications. |
| **BUG-05** | Branch Stats RBAC Leak | Non-admin users received branch-wide KPI metrics. | Added `RolesGuard` restricting `GET /dashboard/stats` to `SUPER_ADMIN` and `BRANCH_ADMIN`. |
| **BUG-06** | 4 Test Notifications Left After Phase 5 E2E Tests | Automated E2E tests generated 4 mock notification records (`#LEAD-1016`). | Identified exact record IDs and purged them, restoring notification count from 117 to exactly 113. |
| **BUG-07** | Local WhatsApp Template String Substitution | Outbound template sends performed string replace and dispatched plain text. | Replaced with genuine Meta Graph API template JSON payload complying with Meta policy. |
| **BUG-08** | Broadcast Queue Race Condition & Duplicate Dispatch | Concurrent workers picked up the same `QUEUED` recipients during batch sends. | Implemented atomic SQL claim `UPDATE ... WHERE status = 'QUEUED'` with row lock. |
| **BUG-09** | Webhook Fail-Closed Bypass on Unmatched Integration | Webhook handler allowed unmatched payloads to pass when integration was null. | Added fail-closed check throwing `401 UnauthorizedException` when integration is missing. |

### 14.2 Mandatory Architectural Invariant Rules (NEVER VIOLATE)

1. **Live Database Protection:** Never execute migrations, seed scripts, or schema changes directly on `vtech_crm` without a verified backup and prior staging validation.
2. **Strict Multi-Tenancy:** Never omit `organizationId` or `branchId` from database queries or API controllers.
3. **No Real Customer Messages:** All WhatsApp testing must strictly use dedicated Meta test numbers whitelisted in the Meta developer portal.
4. **Preserve Customer Records:** Ananya Rao records (`LEAD-BULK-1208` and `LEAD-1016`) must remain independent. `LEAD-WA-6807` must be preserved. Meera Nair must remain assigned to Vishnu and Ram.
5. **Fail-Closed Webhook Mode:** In production, any webhook request with missing or invalid `X-Hub-Signature-256` HMAC signature must be immediately rejected with HTTP 401.
6. **Encrypted Credentials:** All external API secrets, tokens, and app secrets must be encrypted using AES-256-GCM (`enc:v1:...`) and sanitized with `'••••••••'` before API serialization.

---
*End of `memory.md` — Authoritative Reference for V-TECH Education CRM*

