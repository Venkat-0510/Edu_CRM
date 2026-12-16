# V-TECH CRM — WhatsApp Post-Migration Smoke Test Preparation Report

**Document Target:** Production Environment (`vtech_crm`)  
**Designated Test Recipient:** `+91 8217286727` (Lead `LEAD-WA-1016`, Venkat)  
**Migration State:** `20261112_whatsapp_roadmap_additive` **Applied & Verified**  
**Audit Date:** November 13, 2026  
**Status:** **PHASE 1 COMPLETE — STOPPED AWAITING AUTHORIZATION FOR PHASE 2 OUTBOUND TESTS**

---

## EXECUTIVE SUMMARY

Following the successful application of the additive migration `20261112_whatsapp_roadmap_additive` to `vtech_crm`, a comprehensive **Read-Only Verification (Phase 1)** was executed. 

- **Zero messages were sent** to any recipient.
- **Zero production records were altered or deleted.**
- The production WhatsApp inbox query error (`The column delivery_status does not exist`) is **100% resolved**.
- The Meta Access Token was decrypted and verified live against Meta Graph API v21.0: **HTTP 200 OK, Quality Rating: GREEN**.
- One critical configuration gap was identified: **AWS S3 Bucket Region Mismatch** (`us-east-1` in `.env` vs actual bucket location `ap-south-1`).

---

## SECTION 1: VERIFIED RESULTS (READ-ONLY VERIFICATION)

### 1. Backend & Frontend Service Health
- **Backend API (Port 3001):** Active and responding. Swagger documentation accessible at `http://localhost:3001/api/docs` (HTTP 200).
- **Frontend Application (Port 3000):** Active and rendering. Next.js web application returns HTTP 200.

### 2. WhatsApp Inbox Loading
- **Database Query Verification:** Executed `prisma.whatsAppMessage.findMany` with `deliveryStatus`, `deliveredAt`, `readAt`, and `mediaUrl`.
- **Status:** **PASS.** Successfully loaded existing conversation threads from `vtech_crm` without error. The missing column 500 error is completely resolved.

### 3. Production Database Schema Integrity (`vtech_crm`)
- **`whatsapp_messages`:** Expanded from 8 to **20 columns** (`delivery_status`, `delivered_at`, `read_at`, `failed_at`, `error_message`, `media_type`, `media_url`, `media_filename`, `media_mime_type`, `meta_media_id`, `sender_name`, `raw_payload`).
- **`broadcast_campaigns.scheduled_at`:** Present (`TIMESTAMP 6`).
- **New Tables:** `whatsapp_templates`, `whatsapp_conversation_states`, `whatsapp_opt_outs` verified with all foreign keys, unique constraints, and indexes.

### 4. Meta Access Token Live Validation
- **Token Format:** Stored in `branch_integrations` encrypted via AES-256-GCM (`enc:v1:...`).
- **Decryption:** Decrypts cleanly with `WHATSAPP_ENCRYPTION_KEY` (208 characters, prefix `EAAQ`).
- **Live Meta Graph API (v21.0) Verification:**
  - Query: `GET https://graph.facebook.com/v21.0/1226587657206887`
  - HTTP Status: **200 OK**
  - Phone Number ID: `1226587657206887`
  - Display Phone Number: `+91 94808 17614`
  - Verified Business Name: `V-Techno Academy`
  - Quality Rating: **GREEN**

### 5. Meta App Secret & Verify Token
- **App Secret:** Present in `branch_integrations`, encrypted with AES-256-GCM (`enc:v1:...`). Decrypts cleanly to a valid 32-character secret.
- **Verify Token:** Present in `branch_integrations`, encrypted with AES-256-GCM (`enc:v1:...`). Decrypts cleanly to 27 characters.
- **Branch Association:** Associated with Branch `VG3` (`V-TECH SOLUTIONS`, ID `7f258702-b58d-4e7c-b08f-710c359250aa`).

### 6. WebSocket Authentication & Gateway
- **Gateway:** Connected on `http://localhost:3001` via `socket.io-client`.
- **Authentication:** Tested with JWT signed with `JWT_SECRET`.
- **Result:** **PASS.** Client authenticated cleanly and joined tenant-secured room (`Socket ID: syJrDuSbsLwfIZy8AAAC`).

### 7. Background Scheduler & Worker
- **Service:** `BroadcastQueueService` implements `OnModuleInit` and `OnModuleDestroy`.
- **Scheduler:** Active `setInterval` polling every 30 seconds for scheduled campaigns (`checkAndRunScheduledCampaigns`).
- **Recovery:** Startup hook (`recoverInterruptedCampaigns`) ready to unstick orphaned `SUBMITTED` recipients upon restart.

### 8. Designated Test Recipient Status (`+91 8217286727`)
- **Lead Profile in `vtech_crm`:** `LEAD-WA-1016` (Venkat).
- **Existing Message History:** 30 messages in `whatsapp_messages`.
- **Opt-Out Compliance Status:** **Active (Not Opted Out)**. Verified zero entries in `whatsapp_opt_outs`.

---

## SECTION 2: FAILED CHECKS

### ❌ S3 Bucket Region Mismatch
- **Configured Region in `backend/.env`:** `AWS_REGION=us-east-1`
- **Target Bucket:** `vtech-crm-whatsapp-media`
- **Error Observed:**
  > `PermanentRedirect: The bucket you are attempting to access must be addressed using the specified endpoint. Please send all future requests to this endpoint.`
- **Diagnostic Result:** The S3 bucket `vtech-crm-whatsapp-media` is physically hosted in **`ap-south-1` (Asia Pacific - Mumbai)**. When queried with `region: 'ap-south-1'`, the AWS SDK connected and listed bucket objects successfully.

---

## SECTION 3: CONFIGURATION GAPS

The following 3 configuration gaps should be resolved for full production readiness:

| # | Configuration Item | Current Setting | Recommended Production Setting | Impact |
| :---: | :--- | :--- | :--- | :--- |
| **1** | **AWS S3 Bucket Region** | `AWS_REGION=us-east-1` | `AWS_REGION=ap-south-1` | Resolves `PermanentRedirect` error; enables durable S3 media uploads/downloads. |
| **2** | **Webhook Signature Enforcement** | `WHATSAPP_ENFORCE_WEBHOOK_SIGNATURE=false` | `WHATSAPP_ENFORCE_WEBHOOK_SIGNATURE=true` | Since the App Secret is now verified in `branch_integrations`, enabling this activates fail-closed security against forged webhooks. |
| **3** | **Webhook Callback URL** | Ephemeral ngrok tunnel (`https://31ae-2401-4900-c8f1-cbb-e46c-99b3-f0af-82ce.ngrok-free.app`) | Permanent domain (`https://crm.vidyavahini.org/api/v1/whatsapp/webhook`) | Prevents webhook disruption when the local ngrok process restarts or expires. |

---

## SECTION 4: PHASE 2 SMOKE-TEST CHECKLIST (AWAITING AUTHORIZATION)

All tests below are isolated strictly to **`+91 8217286727`**. No real students or leads will be contacted.

```mermaid
sequenceDiagram
    autonumber
    participant Engineer as Authorized Tester
    participant CRM as V-TECH Backend API
    participant Meta as Meta Graph API (v21.0)
    participant Device as Test Phone (+91 8217286727)

    Note over Engineer,Device: Outbound Template Dispatch (ST-01)
    Engineer->>CRM: POST /api/v1/whatsapp/send-template
    CRM->>Meta: POST /v21.0/1226587657206887/messages (type: "template")
    Meta-->>CRM: 200 OK { id: "wamid.HBg..." }
    Meta->>Device: Template notification arrives

    Note over Engineer,Device: Delivery & Read Webhook Processing (ST-02, ST-03)
    Meta->>CRM: POST /api/v1/whatsapp/webhook (status: "delivered")
    CRM->>CRM: Update deliveryStatus = "DELIVERED"
    Device->>Meta: User opens WhatsApp chat
    Meta->>CRM: POST /api/v1/whatsapp/webhook (status: "read")
    CRM->>CRM: Update deliveryStatus = "READ"

    Note over Engineer,Device: 2-Way Conversational Response & Opt-Out (ST-04, ST-07)
    Device->>Meta: User replies "Interested in Java Course"
    Meta->>CRM: POST /api/v1/whatsapp/webhook (type: "text")
    CRM->>CRM: Link to LEAD-WA-1016 & emit WebSocket event
    Device->>Meta: User replies "STOP"
    Meta->>CRM: POST /api/v1/whatsapp/webhook (text: "STOP")
    CRM->>CRM: Insert into whatsapp_opt_outs table
```

### Detailed Smoke-Test Specification:

| Test ID | Test Name | API Endpoint / UI Location | Preconditions | Expected Result | Actual Status |
| :---: | :--- | :--- | :--- | :--- | :---: |
| **ST-01** | **Outbound Approved Template Dispatch** | `POST /api/v1/whatsapp/send-template` | Test phone is whitelisted; template `welcome_orientation` is APPROVED | HTTP 200; Meta returns `wamid`; template arrives on test phone | ⏳ *Awaiting Authorization* |
| **ST-02** | **Delivery Receipt Callback** | `POST /api/v1/whatsapp/webhook` | Test phone receives template | Webhook updates `delivery_status = 'DELIVERED'`, `delivered_at = NOW()` | ⏳ *Awaiting Authorization* |
| **ST-03** | **Read Receipt Callback** | `POST /api/v1/whatsapp/webhook` | Test phone opens template message | Webhook updates `delivery_status = 'READ'`, `read_at = NOW()` | ⏳ *Awaiting Authorization* |
| **ST-04** | **Inbound Interactive Text Message** | `POST /api/v1/whatsapp/webhook` | Test phone sends: *"Testing V-TECH CRM connection"* | Message saved to `whatsapp_messages`; associated with `LEAD-WA-1016` | ⏳ *Awaiting Authorization* |
| **ST-05** | **Inbound Media Processing** | `POST /api/v1/whatsapp/webhook` | Test phone sends an image or PDF attachment | Attachment downloaded from Meta CDN; saved to storage; thumbnail visible in CRM | ⏳ *Awaiting Authorization* |
| **ST-06** | **24h Window Freeform Outbound** | `POST /api/v1/whatsapp/send` | Inbound message received within last 24h | Freeform text dispatches without requiring a Meta template | ⏳ *Awaiting Authorization* |
| **ST-07** | **Inbound Opt-Out (DNC) Processing** | `POST /api/v1/whatsapp/webhook` | Test phone sends keyword: *"STOP"* | Lead receives opt-out confirmation; record added to `whatsapp_opt_outs` | ⏳ *Awaiting Authorization* |
| **ST-08** | **Broadcast DNC Exclusion Filter** | Broadcast Audience Builder | `whatsapp_opt_outs` contains `918217286727` | Recipient is automatically excluded from audience list | ⏳ *Awaiting Authorization* |

---

## FINAL CONCLUSION & RECOMMENDATION

1. **Read-Only Verification:** **PASSED (100% Non-Destructive).**
2. **Database Status:** Production database `vtech_crm` is stable, healthy, and all WhatsApp tables/columns are verified.
3. **Action Recommended Before Smoke Testing:**
   - Update `AWS_REGION=ap-south-1` in `backend/.env` to resolve the S3 media storage redirection error.
4. **Execution Gate:**
   - **STOPPED.** No outbound messages have been sent. Awaiting explicit authorization before executing Phase 2 Smoke Tests against `+91 8217286727`.

