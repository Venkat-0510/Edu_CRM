# V-TECH CRM — WhatsApp Broadcast Module Technical Audit Report

**Audit Target:** V-TECH Education CRM — WhatsApp Broadcast Module  
**Audit Scope:** Full Stack (Backend Controllers, Services, DTOs, Queue/Worker Engine, Database Models, Webhook Ingestion, Security/Multi-Tenancy, and Frontend Next.js Components)  
**Audit Date:** November 13, 2026  
**Auditor:** Antigravity Agentic Assistant (DeepMind)  

---

## 1. EXECUTIVE SUMMARY

The WhatsApp Broadcast module in V-TECH CRM provides large-scale outbound template messaging to prospective students and enrolled leads. It supports audience segmentation, Meta-approved template selection, scheduled dispatch, rate limiting, and delivery tracking.

A comprehensive architectural, security, and code audit of the entire Broadcast subsystem was performed against project documentation (SRS, PRD, SAD, API Design, Security & Permissions, and UI-UX specifications).

### Audit Verdict: **NEEDS REMEDIATION BEFORE PRODUCTION**
The module possesses a solid architectural foundation (tenant-isolated Prisma models, background scheduling worker, and atomic recipient claiming). However, **10 critical defects and missing capabilities** were confirmed across audience filtering, template parameter resolution, out-of-order webhook state machines, opt-out rechecking on retries, lifecycle controls (pause/resume), bulk retry handling, and hardcoded API URLs.

All confirmed defects will be fixed, verified through automated unit and integration tests, and audited for production readiness.

---

## 2. INVENTORY OF AUDITED COMPONENTS

| Component | Path | Responsibility |
| :--- | :--- | :--- |
| **Prisma Schema** | `backend/prisma/schema.prisma` | Data models: `BroadcastCampaign` and `BroadcastRecipient` |
| **Broadcast Controller** | `backend/src/modules/communication/broadcast/controllers/broadcast.controller.ts` | REST endpoints for campaign lifecycle, audience preview, stats, and retries |
| **Broadcast DTOs** | `backend/src/modules/communication/broadcast/dto/broadcast.dto.ts` | Request validation schemas for create, update, and schedule operations |
| **Broadcast Service** | `backend/src/modules/communication/broadcast/services/broadcast.service.ts` | Campaign lifecycle, pre-flight validation, recipient snapshotting |
| **Audience Service** | `backend/src/modules/communication/broadcast/services/broadcast-audience.service.ts` | Multi-criteria audience query, phone normalization, opt-out filtering, deduplication |
| **Queue & Worker Engine** | `backend/src/modules/communication/broadcast/services/broadcast-queue.service.ts` | Scheduled job polling, rate limiting (12 msgs/sec), worker restart recovery, atomic claiming |
| **Webhook Integration** | `backend/src/modules/communication/whatsapp/services/whatsapp.service.ts` | Meta status callback ingestion, recipient status update, campaign counter aggregation |
| **Frontend UI View** | `frontend/src/modules/communication/components/whatsapp-broadcast-view.tsx` | 4-step creation wizard, campaign dashboard, live metrics, recipient delivery reports |

---

## 3. CONFIRMED DEFECTS & ARCHITECTURAL GAPS

### Defect BC-DEF-01: Runtime Crash on Assigned User Filter in Audience Resolution (Severity: HIGH)
- **Location:** `backend/src/modules/communication/broadcast/services/broadcast-audience.service.ts:109`
- **Root Cause:** The query builder accesses `where.assignedToId = { in: validAssigned };`. However, `model Lead` in Prisma defines `assignedUserId` (along with `assignedTelecallerId` and `assignedCounselorId`). The column `assignedToId` does not exist in the database.
- **Impact:** Any attempt to filter broadcast recipients by counselor or assigned staff throws an unhandled Prisma runtime validation error (`Unknown argument where.assignedToId`), causing HTTP 500.
- **Fix:** Update field mapping to `where.assignedUserId = { in: validAssigned };`.

---

### Defect BC-DEF-02: Template Parameter Mappings Discarded on Campaign Creation (Severity: HIGH)
- **Location:** `backend/src/modules/communication/broadcast/services/broadcast.service.ts:103, 159`
- **Root Cause:** `CreateBroadcastDto` accepts `parameterMapping?: Record<string, string>`, but `createCampaign` only stores `dto.audienceFilter`. `dto.parameterMapping` is never persisted into `audienceFilter.templateVariables`.
- **Impact:** Custom parameter mappings selected in the UI wizard are lost upon save. When launching, the engine falls back to hardcoded 3-variable defaults (`1: Name, 2: Course, 3: Branch`), breaking templates that map variables to phone, city, or email.
- **Fix:** Ensure `dto.parameterMapping` is merged into `audienceFilter.templateVariables` upon creation and update.

---

### Defect BC-DEF-03: Limited Lead Fields in Audience Resolution (Severity: MEDIUM)
- **Location:** `backend/src/modules/communication/broadcast/services/broadcast-audience.service.ts:200-210`
- **Root Cause:** `eligibleRecipients` only captures `contactId`, `recipientName`, `phoneNumber`, `course`, and `branchName`. Important CRM fields such as `email`, `city`, `leadNumber`, and `status` are omitted.
- **Impact:** Templates with variables like `{{city}}` or `{{email}}` cannot resolve values dynamically and render blank or placeholder strings.
- **Fix:** Include `city`, `email`, `leadNumber`, and `status` in `AudienceResolutionResult.eligibleRecipients` and expand template parameter interpolation.

---

### Defect BC-DEF-04: Opt-Out Consent Bypass in Recipient Retry (Severity: CRITICAL / COMPLIANCE)
- **Location:** `backend/src/modules/communication/broadcast/services/broadcast-queue.service.ts:365-433`
- **Root Cause:** `retryRecipient` calls `whatsAppService.sendTemplateMessage(...)` without checking `whatsAppService.isOptedOut`. While `sendTemplateMessage` throws an exception, `retryRecipient` records it as an unexpected `RETRY_ERROR` instead of recognizing opt-out status.
- **Impact:** If a contact texted `"STOP"` after the initial campaign failed, retrying attempts to send before being intercepted, violating pre-send compliance requirements.
- **Fix:** Add an explicit `isOptedOut` pre-check in `retryRecipient`. If opted out, mark recipient as `FAILED` (`errorCode: 'OPTED_OUT'`) and abort before calling dispatch.

---

### Defect BC-DEF-05: Out-of-Order Webhook Status Downgrade (Severity: HIGH)
- **Location:** `backend/src/modules/communication/whatsapp/services/whatsapp.service.ts:959-975` and `broadcast.service.ts:801-819`
- **Root Cause:** Status updates blindly overwrite `recipient.status = statusUpper`. If Meta status callbacks arrive out-of-order (e.g., `sent` arriving after `delivered`, or `delivered` arriving after `read`), the recipient status is downgraded.
- **Impact:** Accurate delivery metrics are corrupted; messages actually read by leads appear only as `sent` or `delivered`.
- **Fix:** Enforce monotonic status progression: `QUEUED (0) -> SUBMITTED (1) -> SENT (2) -> DELIVERED (3) -> READ (4)`. Prohibit overwriting higher progression states.

---

### Defect BC-DEF-06: Duplicate Processing on Re-Delivered Meta Webhooks (Severity: MEDIUM)
- **Location:** `backend/src/modules/communication/whatsapp/services/whatsapp.service.ts:955-1000`
- **Root Cause:** When Meta retries identical status webhooks, the service performs redundant database updates and counter aggregations even if `recipient.status === statusUpper`.
- **Impact:** Excessive database I/O and potential lock contention during high-volume broadcasts.
- **Fix:** Add an idempotency guard: if the incoming webhook status matches the recipient's current status and timestamps are already populated, skip database writes.

---

### Defect BC-DEF-07: Missing Campaign Pause & Resume Controls (Severity: MEDIUM)
- **Location:** `backend/src/modules/communication/broadcast/services/broadcast.service.ts` & `broadcast-queue.service.ts`
- **Root Cause:** The system only supports `launchCampaign` and `cancelCampaign`. There is no mechanism to temporarily pause an active broadcast (e.g., if a template error or Meta credit issue occurs) and resume it later.
- **Impact:** Operators must cancel the entire campaign and recreate it from scratch if an issue arises mid-flight.
- **Fix:** Add `pauseCampaign` (`POST :id/pause`) and `resumeCampaign` (`POST :id/resume`) endpoints and worker check.

---

### Defect BC-DEF-08: Missing Bulk Retry for Failed Recipients (Severity: MEDIUM)
- **Location:** `backend/src/modules/communication/broadcast/controllers/broadcast.controller.ts`
- **Root Cause:** Only single-recipient retry (`POST :id/recipients/:recipientId/retry`) is implemented.
- **Impact:** In campaigns with dozens of transient failures, administrators must manually click retry on each recipient row one by one.
- **Fix:** Add `POST :id/retry-failed` to bulk re-enqueue all eligible failed recipients and trigger the queue worker.

---

### Defect BC-DEF-09: Unreferenced Polling Interval Leaking Timers (Severity: LOW)
- **Location:** `backend/src/modules/communication/broadcast/services/broadcast-queue.service.ts:28`
- **Root Cause:** `setInterval` for checking scheduled campaigns runs indefinitely without `.unref()`, causing Jest worker leaks and preventing graceful shutdown.
- **Fix:** Call `.unref()` on `scheduleCheckTimer`.

---

### Defect BC-DEF-10: Hardcoded `localhost:3001` in Frontend API Calls (Severity: MEDIUM)
- **Location:** `frontend/src/modules/communication/components/whatsapp-broadcast-view.tsx`
- **Root Cause:** All 14 API fetch calls in the view use hardcoded `http://localhost:3001`.
- **Impact:** When deployed to staging or production environments, the frontend fails to communicate with the API server.
- **Fix:** Adopt `const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1';`.

---

## 4. ACTION PLAN & NEXT PHASES

1. **PHASE B (Defect Fixes):**
   - Fix `broadcast-audience.service.ts` (assigned user query, lead fields).
   - Fix `broadcast.service.ts` (parameter mapping persistence, pause/resume, bulk retry, deduplicated recipient creation).
   - Fix `broadcast-queue.service.ts` (pause check, unref timer, opt-out check in retries, transient error detection).
   - Fix `whatsapp.service.ts` (monotonic status state machine, webhook deduplication).
   - Fix `whatsapp-broadcast-view.tsx` (API_BASE normalization, pause/resume UI, bulk retry button).
2. **PHASE C (Database & Security Audit):**
   - Verify Prisma schema constraints and foreign keys.
   - Verify tenant and branch isolation guards on all new endpoints.
3. **PHASE D (Automated Regression Testing):**
   - Implement new comprehensive Jest test suite covering BC-01 through BC-06.
   - Run full test suite and verify 100% pass rate.
4. **PHASE E (Frontend Build & Verification):**
   - Run Next.js lint / build checks to ensure zero typing or compilation regressions.

