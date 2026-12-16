-- Additive migration for WhatsApp Roadmap (WA-02 to WA-08)
-- Tables and columns added idempotently with IF NOT EXISTS

-- 1. WhatsApp Messages Additive Columns
ALTER TABLE "whatsapp_messages"
  ADD COLUMN IF NOT EXISTS "media_type" VARCHAR(50),
  ADD COLUMN IF NOT EXISTS "media_url" TEXT,
  ADD COLUMN IF NOT EXISTS "media_filename" VARCHAR(255),
  ADD COLUMN IF NOT EXISTS "media_mime_type" VARCHAR(100),
  ADD COLUMN IF NOT EXISTS "meta_media_id" VARCHAR(100),
  ADD COLUMN IF NOT EXISTS "delivery_status" VARCHAR(30),
  ADD COLUMN IF NOT EXISTS "delivered_at" TIMESTAMP(6),
  ADD COLUMN IF NOT EXISTS "read_at" TIMESTAMP(6),
  ADD COLUMN IF NOT EXISTS "failed_at" TIMESTAMP(6),
  ADD COLUMN IF NOT EXISTS "error_message" TEXT,
  ADD COLUMN IF NOT EXISTS "sender_name" VARCHAR(150),
  ADD COLUMN IF NOT EXISTS "raw_payload" JSONB;

CREATE INDEX IF NOT EXISTS "idx_whatsapp_message_status" ON "whatsapp_messages"("delivery_status");

-- 2. Broadcast Campaign Additive Scheduled Columns
ALTER TABLE "broadcast_campaigns"
  ADD COLUMN IF NOT EXISTS "scheduled_at" TIMESTAMP(6);

-- 3. WhatsApp Templates Table
CREATE TABLE IF NOT EXISTS "whatsapp_templates" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "organization_id" UUID NOT NULL,
  "branch_id" UUID,
  "name" VARCHAR(150) NOT NULL,
  "meta_template_id" VARCHAR(100),
  "category" VARCHAR(50) NOT NULL DEFAULT 'UTILITY',
  "language" VARCHAR(20) NOT NULL DEFAULT 'en',
  "status" VARCHAR(50) NOT NULL DEFAULT 'PENDING',
  "rejected_reason" TEXT,
  "body_text" TEXT NOT NULL,
  "header_type" VARCHAR(30),
  "header_content" TEXT,
  "footer_text" VARCHAR(255),
  "buttons" JSONB,
  "variables" JSONB,
  "meta_components" JSONB,
  "meta_synced" BOOLEAN NOT NULL DEFAULT false,
  "last_synced_at" TIMESTAMP(6),
  "created_by_id" UUID,
  "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "whatsapp_templates_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "fk_whatsapp_template_org" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "fk_whatsapp_template_branch" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "meta_template_id_key" ON "whatsapp_templates"("meta_template_id") WHERE "meta_template_id" IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS "uniq_whatsapp_template_org_name_lang" ON "whatsapp_templates"("organization_id", "name", "language");
CREATE INDEX IF NOT EXISTS "idx_whatsapp_template_org" ON "whatsapp_templates"("organization_id");
CREATE INDEX IF NOT EXISTS "idx_whatsapp_template_branch" ON "whatsapp_templates"("branch_id");
CREATE INDEX IF NOT EXISTS "idx_whatsapp_template_status" ON "whatsapp_templates"("status");

-- 4. WhatsApp Conversation States Table
CREATE TABLE IF NOT EXISTS "whatsapp_conversation_states" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "organization_id" UUID NOT NULL,
  "branch_id" UUID NOT NULL,
  "phone_number" VARCHAR(50) NOT NULL,
  "last_read_at" TIMESTAMP(6),
  "last_message_at" TIMESTAMP(6),
  "unread_count" INTEGER NOT NULL DEFAULT 0,
  "is_muted" BOOLEAN NOT NULL DEFAULT false,
  "is_blocked" BOOLEAN NOT NULL DEFAULT false,
  "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "whatsapp_conversation_states_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "fk_whatsapp_conv_state_org" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "fk_whatsapp_conv_state_branch" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "uniq_whatsapp_conv_branch_phone" ON "whatsapp_conversation_states"("branch_id", "phone_number");
CREATE INDEX IF NOT EXISTS "idx_whatsapp_conv_branch" ON "whatsapp_conversation_states"("branch_id");
CREATE INDEX IF NOT EXISTS "idx_whatsapp_conv_org" ON "whatsapp_conversation_states"("organization_id");

-- 5. WhatsApp Opt-Outs Table (WA-07)
CREATE TABLE IF NOT EXISTS "whatsapp_opt_outs" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "organization_id" UUID NOT NULL,
  "phone_number" VARCHAR(50) NOT NULL,
  "reason" TEXT,
  "opted_out_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "source" VARCHAR(50) NOT NULL DEFAULT 'USER_REQUEST',

  CONSTRAINT "whatsapp_opt_outs_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "fk_whatsapp_opt_out_org" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "uniq_whatsapp_opt_out_org_phone" ON "whatsapp_opt_outs"("organization_id", "phone_number");
CREATE INDEX IF NOT EXISTS "idx_whatsapp_opt_out_phone" ON "whatsapp_opt_outs"("phone_number");


