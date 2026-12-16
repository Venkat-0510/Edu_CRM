# V-TECH CRM — WhatsApp QA: Failed Tests, Defects & Configuration Gaps

**Audit Date:** November 13, 2026  
**Target Database:** `vtech_crm` (PostgreSQL 5432)  
**Status:** **PRE-PRODUCTION QA DEFECT REGISTER**  

---

## 1. SUMMARY OF DEFECTS & BLOCKERS

| Defect ID | Category | Severity | Summary | Status |
| :---: | :--- | :---: | :--- | :---: |
| **GAP-01** | Infrastructure / DNS | **High** | `crm.vidyavahini.org` does not resolve on public DNS; Meta callback handshake fails with HTTP 400 | **OPEN (External)** |
| **GAP-02** | Data Synchronization | **Medium** | Local `whatsapp_templates` table contains 0 cached records; template sync not yet executed in prod | **OPEN (Operational)** |
| **BLK-01** | Safety Execution Gate | **Info** | Real outbound WhatsApp messages to `+91 8217286727` held pending user approval | **BLOCKED (By Design)** |

---

## 2. DETAILED DEFECT DESCRIPTIONS

### GAP-01: Permanent Webhook Subdomain Unresolved on Public DNS
- **Component:** Network / DNS / Meta Webhook Registration
- **Severity:** High (Required for permanent production without tunneling)
- **Observed Behavior:**
  - Querying `crm.vidyavahini.org` against public DNS (Google 8.8.8.8, Cloudflare 1.1.1.1) returns `DNS_ERROR_RCODE_NAME_ERROR` (`DNS name does not exist`).
  - Attempting to register `https://crm.vidyavahini.org/api/v1/whatsapp/webhook` via Meta Graph API v21.0 returns:
    ```json
    {
      "error": {
        "message": "(#2200) Callback verification failed with the following errors: curl_errno = 56; curl_error = CONNECT tunnel failed, response 502; HTTP Status Code = 502; HTTP Message = Failed to resolve host",
        "type": "OAuthException",
        "code": 2200
      }
    }
    ```
- **Root Cause:** Subdomain `crm.vidyavahini.org` has not yet had an `A` or `CNAME` record created in the authoritative DNS zone for `vidyavahini.org`.
- **Mitigation / Workaround:** Meta's registered callback URL is currently bound to the verified active secure tunnel endpoint (`https://hypsographic-unresponsible-garth.ngrok-free.dev/api/v1/whatsapp/webhook`), allowing inbound webhooks to flow during pre-production QA.
- **Resolution Path:**
  1. Add DNS `A` record for `crm.vidyavahini.org` pointing to the production reverse proxy IP (`103.14.122.66`).
  2. Provision SSL/TLS certificate for `crm.vidyavahini.org`.
  3. Re-run Meta Graph API registration script to bind permanent URL.

---

### GAP-02: Local WhatsApp Template Cache Empty in Production Database
- **Component:** `whatsapp_templates` table / Template Management
- **Severity:** Medium (Operational)
- **Observed Behavior:**
  - Database table `whatsapp_templates` has 0 rows (`prisma.whatsAppTemplate.count() === 0`).
  - Meta Graph API v21.0 query confirms that Meta holds **10 templates** (6 approved: `hello_world`, `admission_notice_1792655925679`, `test_2mb_image_1792651760114`, `testttt`, `sdtgg`, `nbdbsdnb`).
- **Root Cause:** Per the strict pre-migration restrictions, template synchronization scripts (`syncTemplates()`) were deliberately not run on `vtech_crm` to prevent unauthorized write operations during migration verification.
- **Mitigation / Workaround:** When sending templates, `WhatsAppService.sendTemplateMessage` queries Meta directly or can synchronize once authorized.
- **Resolution Path:** Run non-destructive template synchronization `POST /api/v1/whatsapp/templates/sync` upon user approval.

---

### BLK-01: Live Controlled Outbound Message Tests Gated
- **Component:** WA-03, WA-04, WA-06, WA-07 (Live Execution)
- **Severity:** Informational
- **Observed Behavior:** Automated unit tests, integration tests, and read-only Meta API checks pass 100%. Live message dispatch to `+91 8217286727` is intentionally blocked.
- **Root Cause:** Adherence to safety protocol: *"For real outbound WhatsApp messages, STOP/START, live media uploads and other tests that change external or persistent state, show the exact proposed test actions and obtain my approval before executing them."*
- **Resolution Path:** Present proposed actions and obtain explicit user authorization for Phase 2.

---

## 3. ZERO REGRESSION CONFIRMATION
- **Core CRM Tables:** Leads (16), Follow-ups (14), Counselings (5), Notifications (113) remain 100% unaltered.
- **Security Check:** Zero credentials, keys, or tokens exposed in application logs or API responses.
- **Database Schema:** 20 columns on `whatsapp_messages` verified with 0 data loss.

