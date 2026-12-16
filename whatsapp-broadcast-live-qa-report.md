# V-TECH WhatsApp Broadcast Module — Live QA Test Plan & Pre-Flight Verification

**Target Endpoint**: Meta Cloud API v21.0  
**Designated Business Number**: +91 94808 17614 (Phone ID: `1226587657206887`, WABA ID: `28075390038761079`)  
**Designated Test Recipient**: +91 8217286727 (Lead `LEAD-WA-1016`, Venkat)  
**Database**: PostgreSQL `vtech_crm` (Port 5432)  
**Status**: **PRE-FLIGHT VERIFIED — AWAITING EXPLICIT USER AUTHORIZATION**  

---

## 1. Safety & Compliance Pre-Flight Status

### 1.1 Opt-Out State Verification (WA-07)
- In LIVE-05, recipient `+91 8217286727` sent inbound keyword `"STOP"`.
- A valid opt-out record exists in PostgreSQL:
  - **ID**: `c3e84974-dd25-4578-910e-e21c2b38f31b`
  - **Phone Number**: `8217286727`
  - **Reason**: `KEYWORD_STOP`
  - **Timestamp**: `2026-11-13T10:50:34.840Z`
- **Safety Enforcement**:
  - Audience builder automatically excludes this number from eligible broadcast audiences.
  - Pre-send hook in `BroadcastQueueService` rejects dispatch to this number with `OPTED_OUT` error code.
  - Live broadcast dispatch to `+91 8217286727` requires explicit user decision:
    1. **Option A (Demonstrate Opt-Out Safety)**: Include `8217286727` in an audience test to prove that the system safely excludes it and blocks any outbound dispatch.
    2. **Option B (Authorized Reactivation / START)**: Execute LIVE-06 (`START` inbound keyword or manual admin opt-in) to reactivate the number, followed by a controlled 1-recipient broadcast test using the Meta-approved `hello_world` template.

---

## 2. Controlled Live Test Execution Procedure

Upon receiving explicit authorization from the user:

### Step 1: Pre-Execution State Snapshot
- Query current campaign and recipient records.
- Confirm organization ID (`5be7f91b-bed9-41e4-8fac-2c1cbf81d1b3`) and branch ID.
- Confirm only the designated recipient (`+91 8217286727`) is included in the test payload.

### Step 2: Campaign Creation & Pre-Flight Validation
- Endpoint: `POST /api/v1/broadcasts`
- Template: `hello_world` (Meta APPROVED)
- Parameter: `{{1}}` -> `"Venkat"`
- Audience: Scoped strictly to Lead `LEAD-WA-1016` (`+91 8217286727`).
- Validate: `POST /api/v1/broadcasts/:id/validate` returns `isValid: true`.

### Step 3: Controlled Dispatch
- Endpoint: `POST /api/v1/broadcasts/:id/send`
- Capture:
  - Campaign state transition: `DRAFT` -> `QUEUED` -> `PROCESSING` -> `COMPLETED`.
  - Recipient record: `QUEUED` -> `SUBMITTED` -> `SENT`.
  - Genuine Meta WAMID return value.

### Step 4: Webhook Verification
- Webhook signature validation (HMAC SHA-256).
- Monotonic delivery status progression:
  - `SENT` callback
  - `DELIVERED` callback
  - `READ` callback (upon recipient opening the message)

---

## 3. Strict Operating Restrictions

1. **Zero External Broadcasts**: Under no circumstances will any student, lead, or customer other than `+91 8217286727` be contacted.
2. **Credential Protection**: Access tokens, App Secrets, and AWS keys are never printed or logged.
3. **Audit Trail**: Every database state change, webhook event, and Meta response is logged with verified timestamps.
4. **No Destructive Operations**: No database migrations or record deletions will be run.

