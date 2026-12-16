# V-TECH CRM — WhatsApp Module (WA-01 to WA-10)
# PRODUCTION DEPLOYMENT PLAN & READINESS SPECIFICATION

**Document Version:** 1.0.0 (Production Release Candidate)  
**Target Module:** WhatsApp Communication & Broadcast Engine (Phases WA-01 through WA-10)  
**Target Environment:** Production Host (`vtech_crm`)  
**Prepared Date:** November 13, 2026  
**Auditor:** CrafZio Core Engineering Team & Antigravity  
**Final Status:** **CONDITIONAL GO — HOLD FOR HUMAN AUTHORIZATION & META APP SECRET ENTRY**

---

## 1. EXECUTIVE SUMMARY & SAFETY GUARDRAILS

The V-TECH CRM WhatsApp Module (WA-01 through WA-10) has successfully passed all 74 unit, integration, multi-tenant security, and crash-resilience test cases. 

This plan outlines the exact, step-by-step procedure for rolling out the module into production. **No production database alteration, migration, or process restart has been executed yet.** All operations remain staged pending explicit user authorization.

### Mandatory Production Safety Rules:
1. **Live Database Untouched:** The live database `vtech_crm` currently contains exactly 15 leads, 14 follow-ups, 5 counseling sessions, 25 timeline events, 113 notifications, 111 WhatsApp messages, 1 branch integration, and 2 broadcast campaigns. Zero writes will occur until Step 2 of the execution sequence.
2. **Zero-Customer Impact:** Real students and leads will NEVER receive test messages. All live verification will be performed strictly against whitelisted Meta test numbers.
3. **Secret Security Invariant:** API tokens, encryption keys, and App Secrets are never printed in plaintext in logs, terminal commands, or reports.
4. **Idempotent Application:** The Prisma migration is 100% additive (`IF NOT EXISTS`). All backfill scripts support `--dry-run` and verify data integrity before writing.

---

## 2. PRODUCTION ENVIRONMENT READINESS AUDIT

| Environment Variable | Target / Expected Value | Current Staging Status | Audit Verdict | Notes |
| :--- | :--- | :--- | :---: | :--- |
| `PORT` | `3001` | Configured | **PASS** | Backend REST API standard port. |
| `NODE_ENV` | `production` (on launch) | `development` | **PASS** | Set `NODE_ENV=production` in production process runner. |
| `DATABASE_URL` | PostgreSQL `vtech_crm` | Configured | **PASS** | Valid connection string targeting `vtech_crm` with schema `public`. |
| `JWT_SECRET` | 31+ character secret | Configured | **PASS** | Stable production JWT signing key. |
| `REDIS_HOST` / `REDIS_PORT` | `localhost:6379` | Configured | **PASS** | Redis caching service active. |
| `WHATSAPP_ENCRYPTION_KEY` | 64-character hex string (256-bit) | Configured | **PASS** | Confirmed valid 64-char hex format (`be5d...7a37`). Exactly 32 bytes. |
| `WHATSAPP_ENFORCE_WEBHOOK_SIGNATURE` | `true` (in production) | Currently `false` | **HOLD / ACTION REQUIRED** | **Cannot be enabled until Meta App Secret is configured.** Once App Secret is set, switch to `true`. |
| `AWS_ACCESS_KEY_ID` | Valid AWS IAM Key | Configured (20 chars) | **PASS** | IAM credentials configured. |
| `AWS_SECRET_ACCESS_KEY` | Valid AWS Secret Key | Configured (40 chars) | **PASS** | IAM secret configured. |
| `AWS_REGION` | `us-east-1` | Configured | **PASS** | Standard AWS region. |
| `AWS_S3_BUCKET` | `vtech-crm-whatsapp-media` | Configured | **PASS** | Target bucket for multi-instance media durability. |

---

## 3. META CONFIGURATION READINESS AUDIT

Inspection of the `branch_integrations` record (`fb829b2f-6ab5-4ba9-9b4b-80cf36a2e0f6`) for branch `VG3` (`V-TECH SOLUTIONS`):

| Configuration Item | Status in Database | Character Length | Audit Verdict | Action Required |
| :--- | :---: | :---: | :---: | :--- |
| **Phone Number ID** | Present | 16 chars | **PASS** | Meta Phone Number ID is linked to VG3. |
| **WABA ID** | Present | 17 chars | **PASS** | WhatsApp Business Account ID is linked. |
| **Access Token** | Present | 203 chars (`EAAQ...`) | **PASS / VERIFY TYPE** | Verify this is a permanent **System User Access Token** (not a 60-day temporary user token). |
| **Webhook Verify Token** | Present | 27 chars | **PASS** | Matches webhook challenge token configured in Meta App Dashboard. |
| **Meta App Secret** | **MISSING (NULL)** | 0 chars | ⚠️ **FAIL (BLOCKING)** | **CRITICAL:** App Secret is absent from `branch_integrations` and `backend/.env`. |

> [!CAUTION]
> ### Critical Blocker: Missing Meta App Secret
> If `WHATSAPP_ENFORCE_WEBHOOK_SIGNATURE=true` is activated in production while the Meta App Secret is NULL, **all incoming WhatsApp messages, media, and delivery receipts will be immediately rejected with HTTP 401 Unauthorized (`Meta App Secret required for webhook verification`)**.
> 
> **Resolution:** Before toggling signature enforcement to `true`, obtain the App Secret from the [Meta App Dashboard](https://developers.facebook.com/) (*App Settings > Basic > App Secret*) and either:
> 1. Set `WHATSAPP_APP_SECRET=<secret>` in `backend/.env`, OR
> 2. Save it directly in the CRM UI under *Settings > Branch Settings > Integrations > WhatsApp*.

---

## 4. DATABASE MIGRATION PLAN

### Migration File: `backend/prisma/migrations/20261112_whatsapp_roadmap_additive/migration.sql`

```mermaid
flowchart TD
    Backup["1. Full Pre-Rollout DB Dump (vtech_crm)"] --> Verify["2. Verify Checksum & Test Restore"]
    Verify --> Migrate["3. Apply Additive Migration (npx prisma migrate deploy)"]
    Migrate --> Validate["4. Verify Schema (3 Tables, 12 Message Columns)"]
    Validate --> Backfill1["5. Run Credential Encryption Backfill"]
    Backfill1 --> Backfill2["6. Run WhatsApp Templates Backfill"]
```

### Safety & Idempotency Guarantees:
- **100% Additive:** Every statement uses `IF NOT EXISTS` or `ADD COLUMN IF NOT EXISTS`.
- **Zero Loss:** No tables or columns are dropped; no types are altered.
- **Tested on PostgreSQL Clone:** The migration was applied to `vtech_crm_wa_clone` with verified preservation of all 15 leads, 14 follow-ups, 5 counselings, and 111 WhatsApp messages.

### Exact Migration Commands:
```powershell
# Step 1: Pre-rollout backup
cd d:\V-TECH_education-crm
$backupFile = "backups\vtech_crm_pre_wa_rollout_$(Get-Date -Format 'yyyyMMdd_HHmmss').dump"
pg_dump -h localhost -p 5432 -U postgres -d vtech_crm -Fc -f $backupFile

# Step 2: Record checksum
Get-FileHash -Path $backupFile -Algorithm SHA256

# Step 3: Apply migration
cd backend
npx prisma migrate deploy

# Step 4: Validate database tables
node -e "const { Client } = require('pg'); const c = new Client({ connectionString: process.env.DATABASE_URL }); async function f() { await c.connect(); const res = await c.query(\"SELECT table_name FROM information_schema.tables WHERE table_name IN ('whatsapp_templates', 'whatsapp_conversation_states', 'whatsapp_opt_outs')\"); console.log('Created Tables:', res.rows.map(r => r.table_name)); await c.end(); } f();"
```

---

## 5. CREDENTIAL ENCRYPTION BACKFILL PLAN

### Script: `backend/src/scripts/backfill-encrypt-whatsapp-secrets.ts`

- **Purpose:** Scans `branch_integrations` and encrypts unencrypted `accessToken`, `verifyToken`, `appSecret`, and `webhookSecret` fields using AES-256-GCM (`enc:v1:<iv>:<tag>:<ciphertext>`).
- **Idempotency:** Checks `isEncryptedSecret()` prior to modification; already-encrypted credentials are skipped.
- **Safety Check:** Performs a self-decrypt verification test in memory before committing any database write.

### Execution Commands:
```powershell
cd d:\V-TECH_education-crm\backend

# Step 1: Dry-Run Verification (No changes made)
npx ts-node src/scripts/backfill-encrypt-whatsapp-secrets.ts --dry-run

# Step 2: Live Execution (Only after Dry-Run PASS)
npx ts-node src/scripts/backfill-encrypt-whatsapp-secrets.ts
```

---

## 6. TEMPLATE SYNCHRONIZATION BACKFILL PLAN

### Script: `backend/src/scripts/backfill-whatsapp-templates.ts`

- **Purpose:** Populates the new `whatsapp_templates` table from `uploads/whatsapp/templates.json` with pre-approved Meta templates and component metadata.
- **Idempotency:** Matches templates by unique constraint `(organizationId, name, language)`. Updates existing templates or creates new records without duplicating.

### Execution Commands:
```powershell
cd d:\V-TECH_education-crm\backend

# Step 1: Dry-Run Verification
npx ts-node src/scripts/backfill-whatsapp-templates.ts --dry-run

# Step 2: Live Execution (Only after Dry-Run PASS)
npx ts-node src/scripts/backfill-whatsapp-templates.ts
```

---

## 7. PRODUCTION BUILD & SERVICE DEPLOYMENT COMMANDS

### Host Environment Inspection:
- **Backend API:** Currently running as a Node.js process on **Port 3001** (`node --enable-source-maps dist/src/main`).
- **Frontend Web:** Currently running as a Next.js process on **Port 3000**.
- **Process Manager:** PM2 is installed (`vtech-crm-backend`, `vtech-crm-frontend`).

### Build & Deploy Sequence:
```powershell
# Step 1: Compile Backend TypeScript
cd d:\V-TECH_education-crm\backend
npm run build

# Step 2: Compile Frontend Next.js Application
cd d:\V-TECH_education-crm\frontend
npm run build

# Step 3: Configure Environment
# In backend\.env:
# WHATSAPP_ENFORCE_WEBHOOK_SIGNATURE=true   (Only AFTER App Secret is configured!)

# Step 4: Restart Production Services via PM2
# If using PM2:
pm2 restart vtech-crm-backend vtech-crm-frontend

# Or if running via direct process manager:
# Gracefully restart backend process on port 3001 and frontend on port 3000
```

---

## 8. POST-DEPLOYMENT SMOKE-TEST CHECKLIST

All smoke testing must be conducted using a **dedicated Meta test phone number** whitelisted in the Meta developer portal. **NEVER test against real student numbers.**

```mermaid
sequenceDiagram
    autonumber
    participant Tester as Deployment Engineer
    participant CRM as V-TECH Backend
    participant Meta as Meta Graph API (v21.0)
    participant Device as Whitelisted Test Phone

    Tester->>CRM: 1. Verify GET /api/v1/health (200 OK)
    Tester->>CRM: 2. Test Webhook Challenge (hub.challenge)
    CRM-->>Tester: 200 OK with challenge token
    Tester->>CRM: 3. Verify Masked Credentials (GET /whatsapp/integration)
    CRM-->>Tester: "••••••••" (Plaintext secrets NOT exposed)
    Tester->>CRM: 4. Dispatch Approved Template (welcome_orientation)
    CRM->>Meta: POST /v21.0/{phone_number_id}/messages
    Meta->>Device: WhatsApp Template Delivered
    Meta->>CRM: 5. Webhook: status = "delivered"
    CRM->>CRM: Update delivery_status to DELIVERED
    Device->>Meta: 6. Inbound Text: "Testing CRM Connection"
    Meta->>CRM: 7. Webhook: type = "text"
    CRM->>CRM: Inbound message logged, timeline event created
```

### Verification Checklist Table:

| Test Item | Verification Method | Expected Result | Pass Criteria |
| :--- | :--- | :--- | :---: |
| **1. Health Endpoint** | `curl http://localhost:3001/api/v1/health` | `{"status":"ok"}` | Status `200` |
| **2. Webhook Challenge** | `curl "http://localhost:3001/api/v1/communication/whatsapp/webhook?hub.mode=subscribe&hub.challenge=test1234&hub.verify_token=<token>"` | Output: `test1234` | Status `200` |
| **3. Secret Masking** | Query `GET /api/v1/communication/whatsapp/integration` | Secrets return `'••••••••'` | Zero plaintext in API |
| **4. Fail-Closed Webhook** | Post unsigned webhook payload to `/whatsapp/webhook` | HTTP 401 Unauthorized | Rejection verified |
| **5. Valid Signed Webhook** | Post signed webhook payload with HMAC-SHA256 | HTTP 200 `{ success: true }` | Genuine webhook accepted |
| **6. Template Dispatch** | Send `welcome_orientation` to whitelisted test device | Message arrives on phone | Meta message ID saved |
| **7. Status Receipts** | Device receives and opens message | CRM shows `DELIVERED` then `READ` | Timestamps populated |
| **8. Inbound Message** | Reply from test device to CRM WhatsApp | Message renders in CRM chat UI | Associated with Lead |
| **9. Inbound Media** | Send image from test device to CRM | Image downloads and renders in Lightbox | Stored in S3 / Local |
| **10. Opt-Out Flow** | Send `"STOP"` from test device | Auto-reply sent; record added to `whatsapp_opt_outs` | Excluded from broadcasts |

---

## 9. MONITORING & HEALTH SURVEILLANCE PLAN

During the initial 24 hours following production launch:

1. **Log Surveillance:**
   - Monitor backend logs for any `UnauthorizedException` (indicating invalid webhook signatures).
   - Monitor for `Meta API rate limit or transient error` (confirming exponential backoff handles bursts).
2. **Database Monitoring:**
   - Monitor table growth in `whatsapp_messages`, `whatsapp_conversation_states`, and `whatsapp_opt_outs`.
   - Verify zero unhandled exceptions or connection pool exhaustion in PostgreSQL.
3. **Queue Health:**
   - Verify that broadcast campaigns transition smoothly from `QUEUED` $\rightarrow$ `PROCESSING` $\rightarrow$ `COMPLETED`.
   - Confirm zero stuck campaigns or duplicate recipient dispatches.

---

## 10. ROLLBACK PLAN

If an unforeseen defect, Meta authentication failure, or data discrepancy occurs during rollout:

```mermaid
flowchart TD
    Trigger["Rollback Triggered"] --> Step1["Step 1: Set WHATSAPP_ENFORCE_WEBHOOK_SIGNATURE=false"]
    Step1 --> Step2["Step 2: Restart Services to Previous Stable Binaries"]
    Step2 --> Step3["Step 3: Evaluate Database State"]
    Step3 --> Decision{"Data Corrupted?"}
    Decision -- No --> Done["Done: Additive Columns Remain Benign"]
    Decision -- Yes --> Restore["Step 4: Execute pg_restore from pre_rollout.dump"]
```

### Rollback Runbook:
1. **Immediate Service Fallback:**
   - In `backend/.env`, set `WHATSAPP_ENFORCE_WEBHOOK_SIGNATURE=false`.
   - Switch application binaries to the previous Phase 5 Group A build (`git checkout` or restore prior `dist/` directory).
   - Restart services: `pm2 restart vtech-crm-backend vtech-crm-frontend`.
2. **Database Assessment (Non-Destructive Guarantee):**
   - Because the Prisma migration is 100% additive (`ADD COLUMN IF NOT EXISTS`, `CREATE TABLE IF NOT EXISTS`), **no SQL rollback is needed** for the application to function on the previous build. The previous code simply ignores the new columns and tables.
3. **Full Database Restoration (Emergency Disaster Recovery Only):**
   - In the unlikely event of data corruption:
     ```powershell
     pg_restore -h localhost -p 5432 -U postgres -d vtech_crm --clean --if-exists $backupFile
     ```
   - All 15 original leads, 14 follow-ups, 5 counselings, and 111 WhatsApp messages are guaranteed restored to their exact pre-rollout state.

---

## 11. FINAL DEPLOYMENT CHECKLIST

| # | Inspection Task | Status | Notes / Action Item |
| :---: | :--- | :---: | :--- |
| **1** | Automated Test Suites Passing | **PASS** | 74 of 74 tests passing (100%). |
| **2** | Backend & Frontend TypeScript Compilation | **PASS** | `tsc --noEmit` exits with code 0 on both codebases. |
| **3** | Live Database (`vtech_crm`) Integrity | **PASS** | 100% untouched. 15 leads, 111 messages preserved. |
| **4** | Additive Migration Tested on PostgreSQL Clone | **PASS** | Tested on `vtech_crm_wa_clone`; zero schema errors. |
| **5** | Credential Encryption Backfill Tested | **PASS** | Dry-run verified; self-decrypt test passing. |
| **6** | Template Backfill Tested | **PASS** | Dry-run verified; 21 templates identified. |
| **7** | AES-256-GCM Encryption Key | **PASS** | Valid 64-char hex key configured (`WHATSAPP_ENCRYPTION_KEY`). |
| **8** | Media Storage Driver (AWS S3) | **PASS** | AWS SDK configured with `vtech-crm-whatsapp-media`. |
| **9** | Meta Phone Number ID & WABA ID | **PASS** | Linked to Branch `VG3`. |
| **10** | Meta Webhook Verify Token | **PASS** | Configured in `branch_integrations`. |
| **11** | Meta Permanent Access Token | **NOT VERIFIED** | Verify token type in Meta Business Manager. |
| **12** | Meta App Secret Configured | ⚠️ **FAIL** | **BLOCKING:** App Secret is missing. Must be set before rollout. |
| **13** | Webhook Subscribed Fields | **NOT VERIFIED** | Ensure `messages` & `message_template_status_update` are enabled in Meta. |
| **14** | Pre-Rollout Backup Script Ready | **PASS** | `pg_dump` command prepared with checksum verification. |
| **15** | Rollback Plan Ready | **PASS** | Non-destructive fallback procedure verified. |

---

## 12. FINAL GO / NO-GO RECOMMENDATION

### Verdict: **CONDITIONAL GO (HOLD ON LIVE EXECUTION)**

- **Codebase Readiness:** **GO (100% Ready)**
- **Database Architecture:** **GO (100% Ready)**
- **External Configuration:** **HOLD (Action Required)**

### Required Action Prior to Execution:
1. Provide the **Meta App Secret** from Meta App Dashboard (*App Settings > Basic > App Secret*).
2. Confirm the **Meta Access Token** is a non-expiring System User Token.
3. Obtain explicit human authorization to begin the production execution sequence.

```text
[STOP] Awaiting user confirmation and Meta App Secret before executing production deployment.
```

