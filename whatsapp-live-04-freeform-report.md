# V-TECH CRM — LIVE-04 Freeform Outbound Messaging Report

**Audit Target:** Live Production CRM Database (`vtech_crm` on PostgreSQL 5432)  
**Execution Date:** November 13, 2026  
**Status:** **100% VERIFIED (PASS)**  
**Designated Test Recipient:** `+91 8217286727` (Lead `LEAD-WA-1016`, Venkat)  
**Business WhatsApp Number:** `+91 94808 17614` (`V-Techno Academy`, Phone ID: `1226587657206887`, WABA ID: `28075390038761079`)  
**Active Tunnel:** `https://hypsographic-unresponsible-garth.ngrok-free.dev`

---

## 1. EXECUTIVE SUMMARY

Under the approved WhatsApp Phase 2 Controlled Live QA protocol, **LIVE-04 (24h Customer Service Window Freeform Outbound Messaging)** was executed to verify that the CRM can send freeform (non-template) text messages within the active 24-hour customer service window opened by the customer's inbound message in LIVE-03.

- **Precondition Verification:** Passed (24h customer window active, recipient not opted out, lead `LEAD-WA-1016` matched).
- **Outbound Dispatch:** Dispatched freeform text via `POST /api/v1/whatsapp/send`.
- **Payload Architecture:** Non-template payload (`type: "text"` with `"text": { "body": "..." }`).
- **Meta Acceptance:** HTTP 200 OK with WAMID `wamid.HBgMOTE4MjE3Mjg2NzI3FQIAERgSNzdGQkM1RkEzOEVGNEJBQUFCAA==`.
- **Meta Pricing Category:** `"free_customer_service"` (`billable: false`, subtype: `"free_tier"`), confirming Meta recognized the active 24-hour customer window.
- **Delivery Callback:** Meta delivered callback received at `2026-11-13T10:38:44.000Z`, updating `whatsapp_messages.delivery_status = 'DELIVERED'`.
- **CRM Inbox Synchronization:** Confirmed via `GET /api/v1/whatsapp/chats/918217286727`.

---

## 2. PRECONDITIONS AUDIT

| Precondition | Expected State | Actual Verified State | Status |
| :--- | :--- | :--- | :---: |
| **24-Hour Customer Window** | Active based on latest inbound Meta timestamp | Latest inbound at `2026-11-13T10:28:55.000Z`; window expires `2026-11-14T10:28:55.000Z` (~23h 50m remaining) | **PASS** |
| **Opt-Out Compliance** | Phone `918217286727` not in `whatsapp_opt_outs` | Queried `whatsAppOptOut` -> `null` (Active / Eligible) | **PASS** |
| **Lead & Branch Association** | Lead `LEAD-WA-1016`, Branch VG3 | Verified Lead `9e60d754-16c2-4397-94a4-9f0e8bf42207`, Branch `7f258702-b58d-4e7c-b08f-710c359250aa` | **PASS** |
| **Payload Format** | Genuine freeform text (NOT template) | Constructed `type: "text"` with `"text": { "body": "..." }` | **PASS** |
| **Pre-Send Message Counts** | Baseline recording | Total in DB: `114`; Contact count: `33` | **PASS** |

---

## 3. OUTBOUND DISPATCH & META GRAPH API RESPONSE

### Request Details
- **Endpoint:** `POST http://localhost:3001/api/v1/whatsapp/send?branchId=7f258702-b58d-4e7c-b08f-710c359250aa`
- **Caller Identity:** Prem (Branch Admin, `prem@gmail.com`)
- **Submitted Body:**
  ```json
  {
    "to": "918217286727",
    "text": "Hello Venkat! This is a freeform WhatsApp message from V-TECH CRM. We are testing the customer service messaging window. Thank you!",
    "senderName": "Prem (Branch Admin)"
  }
  ```

### Meta Graph API Call
- **Graph API Endpoint:** `https://graph.facebook.com/v21.0/1226587657206887/messages`
- **Graph API Payload Transmitted:**
  ```json
  {
    "messaging_product": "whatsapp",
    "recipient_type": "individual",
    "to": "918217286727",
    "type": "text",
    "text": {
      "body": "Hello Venkat! This is a freeform WhatsApp message from V-TECH CRM. We are testing the customer service messaging window. Thank you!"
    }
  }
  ```

### Meta Graph API Response
- **HTTP Status:** **`200 OK`**
- **Meta Response Payload:**
  ```json
  {
    "success": true,
    "messageId": "wamid.HBgMOTE4MjE3Mjg2NzI3FQIAERgSNzdGQkM1RkEzOEVGNEJBQUFCAA==",
    "data": {
      "messaging_product": "whatsapp",
      "contacts": [
        {
          "input": "918217286727",
          "wa_id": "918217286727"
        }
      ],
      "messages": [
        {
          "id": "wamid.HBgMOTE4MjE3Mjg2NzI3FQIAERgSNzdGQkM1RkEzOEVGNEJBQUFCAA=="
        }
      ]
    }
  }
  ```

---

## 4. DATABASE PERSISTENCE & ROW-LEVEL AUDIT

Querying `whatsapp_messages` in `vtech_crm` for the persisted record:

```sql
SELECT id, branch_id, lead_phone, sender, message_id, delivery_status, delivered_at, read_at, timestamp
FROM whatsapp_messages
WHERE message_id = 'wamid.HBgMOTE4MjE3Mjg2NzI3FQIAERgSNzdGQkM1RkEzOEVGNEJBQUFCAA==';
```

### Actual Persisted Database Row:
| Column | Actual Persisted Value | Verification Status |
| :--- | :--- | :---: |
| `id` | `706a170b-9acb-4370-b3a2-db8d75ac61a6` | **Unique UUIDv4** |
| `branch_id` | `7f258702-b58d-4e7c-b08f-710c359250aa` | **Branch VG3 Confirmed** |
| `lead_phone` | `918217286727` | **Test Recipient Confirmed** |
| `sender` | `AGENT` | **Confirmed** |
| `message_id` | `wamid.HBgMOTE4MjE3Mjg2NzI3FQIAERgSNzdGQkM1RkEzOEVGNEJBQUFCAA==` | **Meta WAMID Confirmed** |
| `delivery_status` | **`DELIVERED`** | **Updated via Webhook** |
| `delivered_at` | **`2026-11-13T10:38:44.000Z`** | **Meta Timestamp Verified** |
| `read_at` | `null` | **Pending User Open** |
| `failed_at` | `null` | **No Failures** |
| `error_message` | `null` | **No Errors** |
| `timestamp` | `2026-11-13T10:38:45.265Z` | **Server Event Time** |
| `created_at` | `2026-11-13T10:38:45.267Z` | **Ingested Instantly** |

### Table Delta & Deduplication
- **Total Messages Before LIVE-04:** `114`
- **Total Messages After LIVE-04:** `115` (**Exact Delta: +1**)
- **Test Contact Messages Before:** `33`
- **Test Contact Messages After:** `34` (**Exact Delta: +1**)
- **Duplicate Records:** **`0`**

---

## 5. META STATUS WEBHOOK CALLBACKS & PRICING VERIFICATION

Meta dispatched two genuine status callbacks via webhook:

### 1. Status: `"sent"`
- **Ngrok Request ID:** `airt_3M35I2umd5MJkJwZ64xWOJy9tJQ` (16:08:46 IST / 10:38:43 UTC)
- **Status Payload:**
  ```json
  {
    "statuses": [
      {
        "id": "wamid.HBgMOTE4MjE3Mjg2NzI3FQIAERgSNzdGQkM1RkEzOEVGNEJBQUFCAA==",
        "status": "sent",
        "timestamp": "1794566323",
        "recipient_id": "918217286727",
        "pricing": {
          "billable": false,
          "pricing_model": "PMP",
          "category": "service",
          "type": "free_customer_service",
          "subtype": "free_tier"
        }
      }
    ]
  }
  ```
- **Significance:** Meta officially classified this transmission under the active 24-hour window as `"type": "free_customer_service"` and `"billable": false`.

### 2. Status: `"delivered"`
- **Ngrok Request ID:** `airt_3M35I5O0SBaOMCbLozYaLUJHxn1` (16:08:47 IST / 10:38:44 UTC)
- **Status Payload:**
  ```json
  {
    "statuses": [
      {
        "id": "wamid.HBgMOTE4MjE3Mjg2NzI3FQIAERgSNzdGQkM1RkEzOEVGNEJBQUFCAA==",
        "status": "delivered",
        "timestamp": "1794566324",
        "recipient_id": "918217286727",
        "pricing": {
          "billable": false,
          "pricing_model": "PMP",
          "category": "service",
          "type": "free_customer_service",
          "subtype": "free_tier"
        }
      }
    ]
  }
  ```
- **Significance:** Confirmed physical delivery to the recipient's phone `+91 8217286727`. Database updated `delivery_status = 'DELIVERED'` and `delivered_at = 2026-11-13T10:38:44.000Z`.

---

## 6. CRM INBOX & THREAD INTEGRITY

The live CRM inbox endpoint (`GET /api/v1/whatsapp/chats/918217286727`) serves the complete chronological thread:

```json
[
  {
    "id": "d0a9a213-cda2-4938-85c4-36e8ccd2cf2a",
    "sender": "AGENT",
    "senderName": "Prem (Branch Admin)",
    "status": "delivered",
    "text": "Welcome and congratulations!! This message demonstrates your ability to send a WhatsApp message notification...",
    "timestamp": "2026-11-13T10:12:14.800Z"
  },
  {
    "id": "b870f10e-c0d8-45ef-9aa6-96edad6cabb8",
    "sender": "LEAD",
    "status": "delivered",
    "text": "Hello",
    "timestamp": "2026-11-13T10:28:03.000Z"
  },
  {
    "id": "5824ddef-9414-44d3-b105-62ec1da5f184",
    "sender": "LEAD",
    "status": "delivered",
    "text": "V-TECH CRM",
    "timestamp": "2026-11-13T10:28:55.000Z"
  },
  {
    "id": "706a170b-9acb-4370-b3a2-db8d75ac61a6",
    "sender": "AGENT",
    "senderName": "Prem (Branch Admin)",
    "status": "delivered",
    "text": "Hello Venkat! This is a freeform WhatsApp message from V-TECH CRM. We are testing the customer service messaging window. Thank you!",
    "timestamp": "2026-11-13T10:38:45.265Z"
  }
]
```

- **Visual Indicator:** Frontend displays `delivered` status with double checkmarks.
- **WebSocket Broadcast:** `whatsapp:message:new` and `whatsapp:message:status` emitted to branch VG3 and organization channels.

---

## 7. SAFETY & ISOLATION AUDIT

- **Contact Isolation:** Exactly `+91 8217286727` contacted. Zero messages sent to other leads or customers.
- **Broadcast Isolation:** Zero broadcast campaigns triggered.
- **Database Safety:** Zero modifications to `leads`, `admissions`, `followups`, or unrelated tables.
- **Credential Protection:** Zero access tokens, app secrets, or verify tokens exposed.

---

## 8. CONCLUSION & NEXT STAGE AUTHORIZATION REQUEST

**LIVE-04 is 100% SUCCESSFUL (PASS).**

In strict adherence to the one-stage-at-a-time protocol, execution is now **STOPPED**.

### Proposed Next Stage: LIVE-05
- **Test ID:** `LIVE-05` (STOP Opt-Out Keyword Processing)
- **Objective:** Verify inbound opt-out handling when the customer texts `"STOP"` to the business WhatsApp number `+91 94808 17614`.
  - Confirm Meta webhook captures the `"STOP"` keyword.
  - Confirm backend creates an entry in `whatsapp_opt_outs`.
  - Confirm subsequent outbound message attempts to this recipient are blocked with an opt-out compliance error.
- **Awaiting User Authorization.**

