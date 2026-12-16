-- CreateTable
CREATE TABLE IF NOT EXISTS "broadcast_campaigns" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "organization_id" UUID NOT NULL,
    "branch_id" UUID,
    "name" VARCHAR(255) NOT NULL,
    "description" TEXT,
    "status" VARCHAR(50) NOT NULL DEFAULT 'DRAFT',
    "campaign_category" VARCHAR(50) NOT NULL DEFAULT 'MARKETING',
    "whatsapp_business_account_id" VARCHAR(100),
    "phone_number_id" VARCHAR(100),
    "template_id" VARCHAR(100) NOT NULL,
    "template_name_snapshot" VARCHAR(150) NOT NULL,
    "template_language" VARCHAR(20) NOT NULL DEFAULT 'en',
    "template_category_snapshot" VARCHAR(50),
    "audience_filter" JSONB,
    "total_recipients" INTEGER NOT NULL DEFAULT 0,
    "queued_count" INTEGER NOT NULL DEFAULT 0,
    "sent_count" INTEGER NOT NULL DEFAULT 0,
    "delivered_count" INTEGER NOT NULL DEFAULT 0,
    "read_count" INTEGER NOT NULL DEFAULT 0,
    "failed_count" INTEGER NOT NULL DEFAULT 0,
    "cancelled_count" INTEGER NOT NULL DEFAULT 0,
    "created_by" UUID,
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "started_at" TIMESTAMP(6),
    "completed_at" TIMESTAMP(6),

    CONSTRAINT "broadcast_campaigns_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "broadcast_recipients" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "campaign_id" UUID NOT NULL,
    "organization_id" UUID NOT NULL,
    "branch_id" UUID,
    "contact_id" VARCHAR(100),
    "phone_number" VARCHAR(50) NOT NULL,
    "recipient_name" VARCHAR(150),
    "consent_snapshot" BOOLEAN NOT NULL DEFAULT true,
    "status" VARCHAR(50) NOT NULL DEFAULT 'QUEUED',
    "rendered_template_parameters" JSONB,
    "whatsapp_message_id" VARCHAR(255),
    "error_code" VARCHAR(100),
    "error_message" TEXT,
    "queued_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "submitted_at" TIMESTAMP(6),
    "sent_at" TIMESTAMP(6),
    "delivered_at" TIMESTAMP(6),
    "read_at" TIMESTAMP(6),
    "failed_at" TIMESTAMP(6),
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "broadcast_recipients_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "whatsapp_opt_outs" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "organization_id" UUID NOT NULL,
    "phone_number" VARCHAR(50) NOT NULL,
    "reason" TEXT,
    "opted_out_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "source" VARCHAR(50) NOT NULL DEFAULT 'USER_REQUEST',

    CONSTRAINT "whatsapp_opt_outs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "idx_broadcast_campaign_org" ON "broadcast_campaigns"("organization_id");
CREATE INDEX IF NOT EXISTS "idx_broadcast_campaign_branch" ON "broadcast_campaigns"("branch_id");
CREATE INDEX IF NOT EXISTS "idx_broadcast_campaign_status" ON "broadcast_campaigns"("status");
CREATE INDEX IF NOT EXISTS "idx_broadcast_campaign_created_at" ON "broadcast_campaigns"("created_at");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "idx_broadcast_recipient_camp_status" ON "broadcast_recipients"("campaign_id", "status");
CREATE INDEX IF NOT EXISTS "idx_broadcast_recipient_msg_id" ON "broadcast_recipients"("whatsapp_message_id");
CREATE INDEX IF NOT EXISTS "idx_broadcast_recipient_org" ON "broadcast_recipients"("organization_id");
CREATE INDEX IF NOT EXISTS "idx_broadcast_recipient_phone" ON "broadcast_recipients"("phone_number");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "idx_whatsapp_opt_out_phone" ON "whatsapp_opt_outs"("phone_number");
CREATE UNIQUE INDEX IF NOT EXISTS "uniq_whatsapp_opt_out_org_phone" ON "whatsapp_opt_outs"("organization_id", "phone_number");

-- AddForeignKey
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_broadcast_campaign_org') THEN
        ALTER TABLE "broadcast_campaigns" ADD CONSTRAINT "fk_broadcast_campaign_org" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_broadcast_campaign_branch') THEN
        ALTER TABLE "broadcast_campaigns" ADD CONSTRAINT "fk_broadcast_campaign_branch" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_broadcast_campaign_user') THEN
        ALTER TABLE "broadcast_campaigns" ADD CONSTRAINT "fk_broadcast_campaign_user" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_broadcast_recipient_campaign') THEN
        ALTER TABLE "broadcast_recipients" ADD CONSTRAINT "fk_broadcast_recipient_campaign" FOREIGN KEY ("campaign_id") REFERENCES "broadcast_campaigns"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_broadcast_recipient_org') THEN
        ALTER TABLE "broadcast_recipients" ADD CONSTRAINT "fk_broadcast_recipient_org" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_broadcast_recipient_branch') THEN
        ALTER TABLE "broadcast_recipients" ADD CONSTRAINT "fk_broadcast_recipient_branch" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_whatsapp_opt_out_org') THEN
        ALTER TABLE "whatsapp_opt_outs" ADD CONSTRAINT "fk_whatsapp_opt_out_org" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;
