# V-TECH CRM — WhatsApp Phase 2 Controlled Live QA Report

**Audit Target:** Live Production CRM Database (`vtech_crm` on PostgreSQL 5432)  
**Execution Date:** November 13, 2026  
**Status:** **STAGE 5 (LIVE-05) COMPLETE — STOPPED AWAITING AUTHORIZATION FOR LIVE-06**  
**Designated Test Recipient:** `+91 8217286727` (Lead `LEAD-WA-1016`, Venkat)  
**Business WhatsApp Number:** `+91 94808 17614` (`V-Techno Academy`, Phone ID: `1226587657206887`, WABA ID: `28075390038761079`)  
**Active Tunnel:** `https://hypsographic-unresponsible-garth.ngrok-free.dev`

---

## 1. CONTROLLED LIVE QA MASTER TRACKER

| Stage ID | Test Name | Target Contact | Method / Action | Result / Status | Artifact Reference |
| :---: | :--- | :--- | :--- | :---: | :--- |
| **LIVE-01** | **Outbound Approved Template Dispatch** | `+91 8217286727` | `POST /api/v1/whatsapp/send-template` (Template: `hello_world`) | **PASS** | `wamid.HBgMOTE4MjE3Mjg2NzI3FQIAERgSQjEyRjNCMURDMzdEODU4NEMxAA==` |
| **LIVE-02** | **Delivered & Read Receipts Verification** | `+91 8217286727` | Webhook receipt status updates (`delivered`, `read`) | **DELIVERED: PASS**<br>**READ: PASS** | `delivered_at: 2026-11-13T10:12:13.000Z`<br>`read_at: 2026-11-13T10:46:45.000Z` |
| **LIVE-03** | **Inbound Reply & CRM Thread Sync** | `+91 8217286727` | Inbound test replies (`"Hello"`, `"V-TECH CRM"`) | **PASS** | [whatsapp-live-03-inbound-report.md](file:///d:/V-TECH_education-crm/whatsapp-live-03-inbound-report.md) |
| **LIVE-04** | **24h Session Freeform Outbound Messaging** | `+91 8217286727` | Freeform text reply within active customer window | **PASS** | [whatsapp-live-04-freeform-report.md](file:///d:/V-TECH_education-crm/whatsapp-live-04-freeform-report.md) |
| **LIVE-05** | **STOP Opt-Out Keyword Processing** | `+91 8217286727` | Inbound `"STOP"` keyword to `whatsapp_opt_outs` | **PASS** | [whatsapp-live-05-stop-optout-report.md](file:///d:/V-TECH_education-crm/whatsapp-live-05-stop-optout-report.md) |
| **LIVE-06** | **START Reactivation & Clean Restoration** | `+91 8217286727` | Inbound `"START"` keyword & opt-out table cleanup | ⏳ **PENDING AUTHORIZATION** | *Awaiting Stage 6 Approval* |

---

## 2. STAGE-BY-STAGE EXECUTION SUMMARY

### Stage 1: LIVE-01 Outbound Approved Template Dispatch
- **Dispatched:** `hello_world` utility template via `POST /api/v1/whatsapp/send-template`.
- **Meta WAMID:** `wamid.HBgMOTE4MjE3Mjg2NzI3FQIAERgSQjEyRjNCMURDMzdEODU4NEMxAA==`
- **Result:** **PASS**. Database row inserted (`id: d0a9a213-cda2-4938-85c4-36e8ccd2cf2a`). Database count: 111 -> 112.

### Stage 2: LIVE-02 Delivery & Read Receipts Verification
- **Meta Webhook Delivery Receipt:** Received at `2026-11-13T10:12:13.000Z`. Status: `DELIVERED`.
- **Meta Webhook Read Receipt:** Received at `2026-11-13T10:46:45.000Z`. Status: `READ`.
- **Result:** **DELIVERED: PASS**; **READ: PASS**.

### Stage 3: LIVE-03 Inbound Reply & CRM Thread Synchronization
- **Inbound Messages Received from Test Recipient (`+91 8217286727`):**
  1. `"Hello"` (`wamid.HBgMOTE4MjE3Mjg2NzI3FQIAEhggQUNBODA5QTRGQUEyMENGMjI5MERCRjFCQUMzNjI4NEYA`) at 15:58:06 IST.
  2. `"V-TECH CRM"` (`wamid.HBgMOTE4MjE3Mjg2NzI3FQIAEhggQUNENkFBNjRCMzdDREM2NTQ1NTI1MzdBNDdCQjg5NjQA`) at 15:58:58 IST.
- **Fail-Closed Security Verification:** Both webhooks passed HMAC SHA-256 signature verification (`WHATSAPP_ENFORCE_WEBHOOK_SIGNATURE=true`).
- **Database Persistence:** Both inserted into `whatsapp_messages` with IDs `b870f10e-c0d8-45ef-9aa6-96edad6cabb8` and `5824ddef-9414-44d3-b105-62ec1da5f184`.
- **Lead Association:** Auto-linked to Lead `LEAD-WA-1016` (Venkat) in Branch VG3 (`7f258702-b58d-4e7c-b08f-710c359250aa`).
- **Result:** **PASS**. Full report in [whatsapp-live-03-inbound-report.md](file:///d:/V-TECH_education-crm/whatsapp-live-03-inbound-report.md).

### Stage 4: LIVE-04 Freeform Outbound Messaging within 24h Customer Window
- **Dispatched:** Freeform text message via `POST /api/v1/whatsapp/send`.
- **Meta Pricing Verification:** Officially classified by Meta as `"category": "service"`, `"type": "free_customer_service"`, `"billable": false`.
- **Delivery & Read Callbacks:** Delivered at `10:38:44Z`, Read at `10:46:45Z`.
- **Reaction Ingested:** Customer reacted with 👍 at `10:47:23Z`.
- **Result:** **PASS**. Full report in [whatsapp-live-04-freeform-report.md](file:///d:/V-TECH_education-crm/whatsapp-live-04-freeform-report.md).

### Stage 5: LIVE-05 STOP Opt-Out Processing & Outbound Protection
- **Inbound STOP Ingested:** Customer texted `"STOP"` at `16:20:34 IST` (`10:50:31 UTC`).
- **Opt-Out Creation:** Automatically upserted into `whatsapp_opt_outs` (`id: c3e84974-dd25-4578-910e-e21c2b38f31b`, `phoneNumber: 8217286727`, `reason: KEYWORD_STOP`).
- **1-to-1 Outbound Protection:** Both freeform (`/send`) and template (`/send-template`) dispatches strictly rejected with `HTTP 400 Bad Request` (`Recipient +918217286727 has opted out of WhatsApp communications (Do Not Contact).`). Zero messages reached Meta.
- **Broadcast Protection:** `BroadcastAudienceService.resolveAudience` automatically excluded `LEAD-WA-1016` with `reason: 'OPTED_OUT'`.
- **Result:** **PASS**. Full report in [whatsapp-live-05-stop-optout-report.md](file:///d:/V-TECH_education-crm/whatsapp-live-05-stop-optout-report.md).

---

## 3. SAFETY & REGRESSION AUDIT

- **Unexpected Recipient Communication:** **NONE.** Only `+91 8217286727` and business `+91 94808 17614` communicated.
- **Unrelated CRM Tables Altered:** **NONE.** Leads, admissions, follow-ups, counseling sessions remain 100% unaltered.
- **Opt-Out State:** `whatsapp_opt_outs` correctly holds `8217286727`.
- **Credential Safety:** Meta access tokens, App Secret, and verify tokens were never exposed or logged.

---

## 4. NEXT PROPOSED STAGE: LIVE-06

**LIVE-06 Objective:** Verify START Reactivation & Clean Restoration.
- The test contact `+91 8217286727` manually sends the keyword `"START"` to `+91 94808 17614`.
- Meta webhook captures the `"START"` keyword.
- Backend automatically deletes the opt-out record from `whatsapp_opt_outs` (`phoneNumber = '8217286727'`).
- Verify the test contact is restored to eligible status for normal 1-to-1 messaging and broadcast audiences.

**Mandatory Rule:** Do not execute LIVE-06 until the user provides explicit authorization.
