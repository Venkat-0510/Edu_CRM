# V-TECH CRM — LIVE-05 STOP Opt-Out Compliance Report

**Audit Target:** Live Production CRM Database (`vtech_crm` on PostgreSQL 5432)  
**Execution Date:** November 13, 2026  
**Status:** **100% VERIFIED (PASS)**  
**Designated Test Recipient:** `+91 8217286727` (Lead `LEAD-WA-1016`, Venkat)  
**Business WhatsApp Number:** `+91 94808 17614` (`V-Techno Academy`, Phone ID: `1226587657206887`, WABA ID: `28075390038761079`)  
**Active Tunnel:** `https://hypsographic-unresponsible-garth.ngrok-free.dev`

---

## 1. EXECUTIVE SUMMARY

Under the approved WhatsApp Phase 2 Controlled Live QA protocol, **LIVE-05 (STOP Opt-Out Keyword Processing & Outbound Protection)** was executed to verify that inbound consent withdrawal (opt-out / Do Not Contact) is automatically recognized, securely persisted, and strictly enforced across both 1-to-1 conversational messaging and broadcast campaigns.

1. **Inbound STOP Recognition:** The customer manually sent `"STOP"` from `+91 8217286727` to `+91 94808 17614`. Meta webhook `airt_3M36izQTAN8MQcIMCkYcqFUbD4e` arrived at 16:20:34 IST, passed fail-closed HMAC SHA-256 signature verification, and was ingested into `whatsapp_messages`.
2. **Opt-Out Table Ingestion:** The backend recognized the `"STOP"` keyword and automatically created an opt-out record in `whatsapp_opt_outs` (`reason: KEYWORD_STOP`, `source: INBOUND_KEYWORD`) tied to Organization `5be7f91b-bed9-41e4-8fac-2c1cbf81d1b3`.
3. **Outbound 1-to-1 Protection:** Any subsequent attempt to send a freeform message (`POST /api/v1/whatsapp/send`) or template message (`POST /api/v1/whatsapp/send-template`) to `+91 8217286727` was rejected before hitting Meta Graph API with `HTTP 400 Bad Request` (`Recipient +918217286727 has opted out of WhatsApp communications (Do Not Contact).`).
4. **Broadcast Protection:** The broadcast audience resolution engine (`BroadcastAudienceService`) automatically identified `+91 8217286727` (`LEAD-WA-1016`), excluded it from `eligibleRecipients`, and flagged it as `reason: 'OPTED_OUT'`.

---

## 2. PRE-TEST INITIAL STATE & AUDIT (STEP 1)

| Check Item | Verified Value | Status |
| :--- | :--- | :---: |
| **Initial Opt-Out Table State** | `whatsapp_opt_outs` row count = `0` | **EMPTY** |
| **Test Number Pre-Test Status** | Phone `8217286727` not in opt-out table | **ACTIVE (ELIGIBLE)** |
| **Target Organization ID** | `5be7f91b-bed9-41e4-8fac-2c1cbf81d1b3` | **VERIFIED** |
| **Target Branch ID** | `7f258702-b58d-4e7c-b08f-710c359250aa` (VG3) | **VERIFIED** |
| **Target Lead Number** | `LEAD-WA-1016` (Venkat, ID `9e60d754-16c2-4397-94a4-9f0e8bf42207`) | **VERIFIED** |

---

## 3. INBOUND STOP WEBHOOK & TELEMETRY (STEP 2)

### Inbound Webhook Telemetry
- **Ngrok Request ID:** `airt_3M36izQTAN8MQcIMCkYcqFUbD4e`
- **Receipt Timestamp:** `2026-11-13T16:20:34+05:30` (`2026-11-13T10:50:34Z`)
- **Meta Event Timestamp:** `1794567031` (`2026-11-13T10:50:31.000Z`)
- **Sender Profile:** Venkat (`wa_id: 918217286727`, User ID: `IN.2235690150528683`)
- **Business Recipient:** `919480817614` (Phone ID: `1226587657206887`)
- **Meta WAMID:** `wamid.HBgMOTE4MjE3Mjg2NzI3FQIAEhggQUNCNDFFQUU0N0UyRjA1OTU5QUZGQjA5MEIyRjRBQkUA`
- **Inbound Message Text:** `"STOP"` (Type: `text`)
- **HMAC SHA-256 Signature:** `sha256=2b51bee1f7f0ee3f927affbb457528eacbd4de0d19aee9465755cdcc162dda1e`
- **Backend Response:** `HTTP 200 OK` `{"success":true,"processed":1}`

### Database Persistence in `whatsapp_opt_outs`
```sql
SELECT id, organization_id, phone_number, reason, source, opted_out_at
FROM whatsapp_opt_outs
WHERE phone_number = '8217286727';
```

| Column | Actual Persisted Value | Audit Status |
| :--- | :--- | :---: |
| `id` | `c3e84974-dd25-4578-910e-e21c2b38f31b` | **UUIDv4 Generated** |
| `organization_id` | `5be7f91b-bed9-41e4-8fac-2c1cbf81d1b3` | **Organization Scoped** |
| `phone_number` | `8217286727` | **10-Digit Normalized** |
| `reason` | **`KEYWORD_STOP`** | **Opt-Out Reason Code** |
| `source` | **`INBOUND_KEYWORD`** | **Inbound Trigger** |
| `opted_out_at` | `2026-11-13T10:50:34.840Z` | **Ingestion Timestamp** |

### Database Persistence in `whatsapp_messages`
- **Message ID:** `871cfab7-cc3c-4ca0-af6d-09476842c090`
- **Sender:** `LEAD`
- **Text:** `STOP`
- **Delivery Status:** `DELIVERED`
- **Timestamp:** `2026-11-13T10:50:31.000Z`

### CRM Opt-Out API Verification
Queried `GET /api/v1/whatsapp/opt-outs` with authorized bearer token:
```json
{
  "success": true,
  "data": [
    {
      "id": "c3e84974-dd25-4578-910e-e21c2b38f31b",
      "organizationId": "5be7f91b-bed9-41e4-8fac-2c1cbf81d1b3",
      "phoneNumber": "8217286727",
      "reason": "KEYWORD_STOP",
      "optedOutAt": "2026-11-13T10:50:34.840Z",
      "source": "INBOUND_KEYWORD"
    }
  ]
}
```

---

## 4. OUTBOUND PROTECTION AUDIT (STEP 3)

To verify that the system strictly forbids sending messages to opted-out contacts, outbound attempts were tested:

### 1. Freeform Outbound Test (`POST /api/v1/whatsapp/send`)
- **Destination:** `918217286727`
- **Payload:** `{"to": "918217286727", "text": "This message must be blocked by opt-out protection"}`
- **Backend Response:** **`HTTP 400 Bad Request`**
- **Response Body:**
  ```json
  {
    "statusCode": 400,
    "error": "Bad Request",
    "message": "Recipient +918217286727 has opted out of WhatsApp communications (Do Not Contact)."
  }
  ```
- **Meta Graph API Calls:** **`0`** (Pre-send compliance interceptor blocked execution).

### 2. Template Outbound Test (`POST /api/v1/whatsapp/send-template`)
- **Destination:** `918217286727`
- **Payload:** `{"to": "918217286727", "templateName": "hello_world"}`
- **Backend Response:** **`HTTP 400 Bad Request`**
- **Response Body:**
  ```json
  {
    "statusCode": 400,
    "error": "Bad Request",
    "message": "Recipient +918217286727 has opted out of WhatsApp communications (Do Not Contact)."
  }
  ```
- **Meta Graph API Calls:** **`0`** (Pre-send compliance interceptor blocked execution).

---

## 5. BROADCAST PROTECTION AUDIT (STEP 4)

The broadcast audience resolution engine (`BroadcastAudienceService.resolveAudience`) was evaluated against active leads in Branch VG3 (`7f258702-b58d-4e7c-b08f-710c359250aa`):

- **Total Active Leads in Branch:** `16`
- **Opt-Out Numbers Matched:** `1` (`8217286727`)
- **Eligible Recipients Count:** `15`
- **Excluded Recipients Count:** `1`
- **Excluded Lead Classification:**
  ```json
  {
    "leadNumber": "LEAD-WA-1016",
    "phone": "918217286727",
    "reason": "OPTED_OUT"
  }
  ```
- **Audience Isolation:** The opted-out test contact is completely omitted from the broadcast recipient list.
- **Broadcast Execution:** Zero broadcasts were initiated.

---

## 6. SAFETY & REGRESSION AUDIT

| Safety Rule | Status | Evidence / Details |
| :--- | :---: | :--- |
| **No Outside Contacts** | **PASS** | Only `+91 8217286727` processed |
| **Zero Unauthorized Messages** | **PASS** | Blocked attempts generated zero outbound HTTP requests to Meta |
| **No Broadcast Sent** | **PASS** | Audience resolution verified read-only; zero campaigns queued |
| **Signature Validation** | **PASS** | `X-Hub-Signature-256` verified via fail-closed HMAC SHA-256 |
| **CRM Data Integrity** | **PASS** | Leads, admissions, follow-ups completely untouched |

---

## 7. CONCLUSION & NEXT STAGE AUTHORIZATION REQUEST

**LIVE-05 is 100% SUCCESSFUL (PASS).**

In strict adherence to the one-stage-at-a-time protocol, execution is now **STOPPED**.

### Proposed Final Stage: LIVE-06
- **Test ID:** `LIVE-06` (START Reactivation & Clean Restoration)
- **Objective:**
  1. The test contact `+91 8217286727` manually sends the keyword `"START"` to `+91 94808 17614`.
  2. Verify Meta webhook captures the `"START"` keyword.
  3. Verify backend deletes the opt-out record from `whatsapp_opt_outs` (`phoneNumber = '8217286727'`).
  4. Verify the test contact is cleanly restored to eligible status.
- **Awaiting User Authorization.**

