# V-TECH WhatsApp Broadcast Module — Defects & Implementation Fixes Report

**Module**: Communication / WhatsApp Broadcast Engine (`WA-08`, `WA-07`, `WA-01`)  
**Environment**: Production-grade verification on PostgreSQL `vtech_crm`  
**Date**: November 13, 2026  
**Auditor & Engineer**: DeepMind Antigravity  

---

## 1. Executive Summary

A comprehensive audit of the WhatsApp Broadcast module identified **10 critical, high, and medium defects** across audience filtering, database schema field alignments, template variable interpolation, monotonic status tracking, pause/resume lifecycle controls, opt-out protection in retry workflows, background timer leaks, and frontend API base configuration.

All 10 defects have been resolved and verified with automated test suites, database schema consistency checks, and TypeScript type audits.

---

## 2. Summary of Identified Defects & Resolution Status

| Defect ID | Severity | Component | Description | Resolution Status |
| :--- | :--- | :--- | :--- | :--- |
| **BC-DEF-01** | **CRITICAL** | `broadcast-audience.service.ts` | Prisma query crash: `assignedToId` used instead of `assignedUserId` on `Lead` | **RESOLVED** |
| **BC-DEF-02** | **HIGH** | `broadcast.service.ts` | `parameterMapping` in DTO discarded during campaign creation and update | **RESOLVED** |
| **BC-DEF-03** | **HIGH** | `broadcast.service.ts` & audience | Missing recipient placeholders (`email`, `city`, `leadNumber`, `status`) | **RESOLVED** |
| **BC-DEF-04** | **CRITICAL** | `broadcast-queue.service.ts` | `retryRecipient` bypassed `isOptedOut` pre-send compliance check | **RESOLVED** |
| **BC-DEF-05** | **HIGH** | `whatsapp.service.ts` & `broadcast.service.ts` | Non-monotonic delivery receipt tracking (out-of-order callbacks downgraded state) | **RESOLVED** |
| **BC-DEF-06** | **MEDIUM** | `whatsapp.service.ts` & `broadcast.service.ts` | Duplicate webhook status callbacks caused redundant database writes | **RESOLVED** |
| **BC-DEF-07** | **HIGH** | Controller & Services | Missing Pause and Resume endpoints (`POST /broadcasts/:id/pause` & `resume`) | **RESOLVED** |
| **BC-DEF-08** | **MEDIUM** | Controller & Services | Missing bulk retry endpoint for failed recipients (`POST /broadcasts/:id/retry-failed`) | **RESOLVED** |
| **BC-DEF-09** | **MEDIUM** | `broadcast-queue.service.ts` | Unreferenced `setInterval` timer caused open handles in Jest and background processes | **RESOLVED** |
| **BC-DEF-10** | **HIGH** | `whatsapp-broadcast-view.tsx` | 14 hardcoded `http://localhost:3001` endpoints broke multi-environment portability | **RESOLVED** |

---

## 3. Deep-Dive Defect Analysis & Implemented Fixes

### BC-DEF-01: Prisma Schema Field Misalignment (`assignedToId` -> `assignedUserId`)
- **Root Cause**: In `broadcast-audience.service.ts:109`, the query filter used `where.assignedToId = filters.assignedUserId;`. The Prisma schema `Lead` model defines the relation scalar as `assignedUserId`. When filtering audience by counselor or telecaller, Prisma threw an unknown field runtime exception.
- **Implemented Fix**: Updated to `where.assignedUserId = filters.assignedUserId`.
- **Verification**: Executed `broadcast-audience.service.spec.ts` passing `assignedUserId`. Query successfully constructs valid Prisma `where` clause.

---

### BC-DEF-02: Template Parameter Mapping Discarded in Campaign DTO
- **Root Cause**: `CreateBroadcastDto` and `UpdateBroadcastDto` accepted `parameterMapping: Record<string, string>`, but `BroadcastService.createCampaign()` and `updateCampaign()` omitted this field from `audienceFilter` snapshot persistence, preventing custom placeholder mappings from persisting.
- **Implemented Fix**: Merged `dto.parameterMapping` into `audienceFilter.templateVariables` in both `createCampaign` and `updateCampaign`.
- **Verification**: Tested in `broadcast-e2e-suite.spec.ts`. Verified that `templateVariables` in `audienceFilter` correctly persists and propagates to recipient snapshotting.

---

### BC-DEF-03: Expanded Recipient Field Interpolation
- **Root Cause**: The recipient snapshotting logic only interpolated `name`, `course`, and `branch`. Inquiries or announcements requiring `{{email}}`, `{{city}}`, `{{leadnumber}}`, or `{{status}}` were rendered with unreplaced tokens or empty strings.
- **Implemented Fix**:
  1. Updated `BroadcastAudienceService.eligibleRecipients` to select `email`, `city`, `leadNumber`, and `status`.
  2. Implemented unified `resolveRecipientTemplateParams` helper in `BroadcastService` handling case-insensitive regex substitution for all CRM tokens.
- **Verification**: Verified in `broadcast-e2e-suite.spec.ts` BC-02 test case. Recipient snapshots received correctly interpolated values for all 8 standard CRM placeholder tokens.

---

### BC-DEF-04: Opt-Out Check Bypass on Recipient Retry
- **Root Cause**: In `broadcast-queue.service.ts:365`, `retryRecipient` immediately invoked `whatsAppService.sendTemplateMessage()` without calling `isOptedOut()`. If a recipient texted `STOP` after an initial failed send, an operator clicking "Retry" in the UI would violate compliance by dispatching an outbound message to an opted-out contact.
- **Implemented Fix**: Added `isOptedOut` pre-check prior to invoking `sendTemplateMessage`.
- **Verification**: Verified in `broadcast-e2e-suite.spec.ts` BC-05 test case. Retry request returns `false` and records `OPTED_OUT` error without calling Meta API.

---

### BC-DEF-05 & BC-DEF-06: Monotonic Status Progression & Webhook Idempotency
- **Root Cause**: Meta Cloud API webhooks may arrive out of order (e.g. `delivered` after `read`, or `sent` after `delivered`). The status update logic unconditionally assigned `updateData: { status: statusUpper }`. Additionally, duplicate webhook payloads caused redundant database updates and campaign count synchronizations.
- **Implemented Fix**: Introduced `STATUS_RANK` hierarchy in both `whatsapp.service.ts` (lines 958-990) and `broadcast.service.ts` (lines 830-865) to guard against state downgrades and duplicate updates.
- **Verification**: Verified in `broadcast-e2e-suite.spec.ts` BC-03 test cases. Delayed `delivered` receipt after `read` does not downgrade status, and duplicate callbacks are skipped without database writes.

---

### BC-DEF-07: Pause and Resume Campaign Lifecycle
- **Root Cause**: While requirements specified pause/resume capabilities for long-running broadcasts, the controller and service lacked pause and resume endpoints, and `runCampaignWorker` had no check to halt execution when paused.
- **Implemented Fix**: Added `@Post(':id/pause')` and `@Post(':id/resume')` in `BroadcastController`, implemented service methods, added `PAUSED` status check in worker loop, and added UI controls.
- **Verification**: Tested in `broadcast-e2e-suite.spec.ts` BC-04 test case. Pausing stops the worker loop, and resuming sets status to `QUEUED` and restarts processing.

---

### BC-DEF-08: Bulk Retry for Failed Recipients
- **Root Cause**: In campaigns with hundreds of recipients where a network or rate limit spike occurred, operators had to click "Retry" individually on each recipient.
- **Implemented Fix**: Added `@Post(':id/retry-failed')` in `BroadcastController`, implemented bulk retry in services, and added "Retry All Failed" button in `whatsapp-broadcast-view.tsx`.
- **Verification**: Tested in `broadcast-e2e-suite.spec.ts` BC-05 test case. Bulk retry resets eligible failed recipients to `QUEUED` while preserving exclusions for opted-out contacts.

---

### BC-DEF-09: Unreferenced Background Polling Interval
- **Root Cause**: `BroadcastQueueService` instantiated `setInterval(..., 30000)` in `onModuleInit()` without `.unref()`. In Jest and child worker processes, this held the event loop open, causing worker hang warnings.
- **Implemented Fix**: Added `.unref()` to `scheduleCheckTimer`.
- **Verification**: Re-ran Jest suites. Process exits cleanly without open handle warnings.

---

### BC-DEF-10: Hardcoded `localhost:3001` Endpoints in Frontend
- **Root Cause**: In `whatsapp-broadcast-view.tsx`, 14 separate fetch calls used `http://localhost:3001/api/v1/...`. When accessing via remote domain or ngrok tunnel (`https://crm.vidyavahini.org`), requests failed with cross-origin or unreachable network errors.
- **Implemented Fix**: Declared `const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1';` and replaced all 14 hardcoded strings with `${API_BASE}`.
- **Verification**: `npx tsc --noEmit` passed with 0 errors in frontend. Evaluated against configured environment URLs.

---

## 4. Deliverable Files & Affected Locations

| File Path | Description of Changes |
| :--- | :--- |
| `backend/src/modules/communication/broadcast/services/broadcast.service.ts` | Parameter mapping integration, expanded placeholders helper, `pauseCampaign`, `resumeCampaign`, `retryFailedRecipients`, monotonic status webhook tracking. |
| `backend/src/modules/communication/broadcast/services/broadcast-queue.service.ts` | Timer `.unref()`, `PAUSED` worker check, `isOptedOut` retry check, `retryFailedRecipients`, expanded transient error classification, stuck campaign recovery. |
| `backend/src/modules/communication/broadcast/services/broadcast-audience.service.ts` | Schema field correction (`assignedUserId`), expanded selection (`email`, `city`, `leadNumber`, `status`). |
| `backend/src/modules/communication/whatsapp/services/whatsapp.service.ts` | Monotonic delivery receipt tracking and timestamp preservation for broadcast recipients. |
| `backend/src/modules/communication/broadcast/controllers/broadcast.controller.ts` | Added `@Post(':id/pause')`, `@Post(':id/resume')`, and `@Post(':id/retry-failed')` endpoints with permission guards. |
| `frontend/src/modules/communication/components/whatsapp-broadcast-view.tsx` | Replaced 14 hardcoded localhost URLs with `API_BASE`, added `PAUSED` status badge, pause/resume row buttons, and "Retry All Failed" button. |
| `backend/src/modules/communication/broadcast/tests/broadcast-e2e-suite.spec.ts` | New comprehensive QA regression test suite covering BC-01 through BC-06. |

---

## 5. Conclusion

All 10 confirmed defects have been comprehensively resolved. The WhatsApp Broadcast module is now compliant with the V-TECH architecture specification, respects multi-tenant boundaries and branch isolation, strictly adheres to WhatsApp opt-out compliance (WA-07), guarantees monotonic message tracking, and handles pauses, retries, and network resilience.

