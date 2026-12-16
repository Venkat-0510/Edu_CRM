-- Phase 5 Group A Additive Migration:
-- 1. Persistent lead assignment foreign keys on leads
-- 2. lead_followups table
-- 3. counseling_sessions table
-- 4. lead_timeline_events table
-- Strictly additive & idempotent; preserves 100% of existing rows and applied migrations.

-- 1. Additive nullable assignment columns on leads
ALTER TABLE "leads" ADD COLUMN IF NOT EXISTS "assigned_user_id" UUID;
ALTER TABLE "leads" ADD COLUMN IF NOT EXISTS "assigned_telecaller_id" UUID;
ALTER TABLE "leads" ADD COLUMN IF NOT EXISTS "assigned_counselor_id" UUID;
ALTER TABLE "leads" ADD COLUMN IF NOT EXISTS "assigned_at" TIMESTAMP(6);

CREATE INDEX IF NOT EXISTS "idx_lead_assigned_user" ON "leads"("organization_id", "assigned_user_id");
CREATE INDEX IF NOT EXISTS "idx_lead_assigned_telecaller" ON "leads"("assigned_telecaller_id");
CREATE INDEX IF NOT EXISTS "idx_lead_assigned_counselor" ON "leads"("assigned_counselor_id");
CREATE INDEX IF NOT EXISTS "idx_lead_org_branch_status" ON "leads"("organization_id", "branch_id", "status");

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_lead_assigned_user') THEN
        ALTER TABLE "leads"
            ADD CONSTRAINT "fk_lead_assigned_user"
            FOREIGN KEY ("assigned_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_lead_assigned_telecaller') THEN
        ALTER TABLE "leads"
            ADD CONSTRAINT "fk_lead_assigned_telecaller"
            FOREIGN KEY ("assigned_telecaller_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_lead_assigned_counselor') THEN
        ALTER TABLE "leads"
            ADD CONSTRAINT "fk_lead_assigned_counselor"
            FOREIGN KEY ("assigned_counselor_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION;
    END IF;
END $$;

-- 2. CreateTable lead_followups
CREATE TABLE IF NOT EXISTS "lead_followups" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "organization_id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,
    "lead_id" UUID NOT NULL,
    "assigned_user_id" UUID,
    "created_by" UUID,
    "completed_by" UUID,
    "followup_code" VARCHAR(50),
    "title" VARCHAR(255) NOT NULL DEFAULT 'Follow-up Call',
    "followup_type" VARCHAR(50) NOT NULL DEFAULT 'Phone Call',
    "priority" VARCHAR(30) NOT NULL DEFAULT 'Medium',
    "scheduled_at" TIMESTAMP(6) NOT NULL,
    "scheduled_date" VARCHAR(30) NOT NULL,
    "scheduled_time" VARCHAR(50),
    "status" VARCHAR(40) NOT NULL DEFAULT 'PENDING',
    "outcome" VARCHAR(120),
    "next_action" VARCHAR(120),
    "notes" TEXT,
    "notes_log" JSONB NOT NULL DEFAULT '[]',
    "reschedule_count" INTEGER NOT NULL DEFAULT 0,
    "rescheduled_from_id" UUID,
    "completed_at" TIMESTAMP(6),
    "cancelled_at" TIMESTAMP(6),
    "cancel_reason" TEXT,
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" TIMESTAMP(6),

    CONSTRAINT "lead_followups_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "idx_followup_org_branch_status" ON "lead_followups"("organization_id", "branch_id", "status");
CREATE INDEX IF NOT EXISTS "idx_followup_lead_scheduled" ON "lead_followups"("lead_id", "scheduled_at");
CREATE INDEX IF NOT EXISTS "idx_followup_assigned_status" ON "lead_followups"("assigned_user_id", "status", "scheduled_at");
CREATE INDEX IF NOT EXISTS "idx_followup_scheduled_at" ON "lead_followups"("scheduled_at");

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_followup_org') THEN
        ALTER TABLE "lead_followups" ADD CONSTRAINT "fk_followup_org"
            FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE NO ACTION;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_followup_branch') THEN
        ALTER TABLE "lead_followups" ADD CONSTRAINT "fk_followup_branch"
            FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE CASCADE ON UPDATE NO ACTION;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_followup_lead') THEN
        ALTER TABLE "lead_followups" ADD CONSTRAINT "fk_followup_lead"
            FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE CASCADE ON UPDATE NO ACTION;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_followup_assigned_user') THEN
        ALTER TABLE "lead_followups" ADD CONSTRAINT "fk_followup_assigned_user"
            FOREIGN KEY ("assigned_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_followup_created_by') THEN
        ALTER TABLE "lead_followups" ADD CONSTRAINT "fk_followup_created_by"
            FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_followup_completed_by') THEN
        ALTER TABLE "lead_followups" ADD CONSTRAINT "fk_followup_completed_by"
            FOREIGN KEY ("completed_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_followup_rescheduled_from') THEN
        ALTER TABLE "lead_followups" ADD CONSTRAINT "fk_followup_rescheduled_from"
            FOREIGN KEY ("rescheduled_from_id") REFERENCES "lead_followups"("id") ON DELETE SET NULL ON UPDATE NO ACTION;
    END IF;
END $$;

-- 3. CreateTable counseling_sessions
CREATE TABLE IF NOT EXISTS "counseling_sessions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "counseling_code" VARCHAR(50),
    "organization_id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,
    "lead_id" UUID NOT NULL,
    "counselor_id" UUID,
    "created_by" UUID,
    "completed_by" UUID,
    "scheduled_at" TIMESTAMP(6) NOT NULL,
    "scheduled_date" VARCHAR(30) NOT NULL,
    "scheduled_time" VARCHAR(40),
    "mode" VARCHAR(80) NOT NULL DEFAULT 'In-Person / Campus Visit',
    "interested_course" VARCHAR(150),
    "status" VARCHAR(50) NOT NULL DEFAULT 'SCHEDULED',
    "outcome" VARCHAR(120),
    "recommendation" VARCHAR(150),
    "next_action" VARCHAR(120),
    "counseling_notes" JSONB,
    "fee_discussion" JSONB,
    "academic_profile" JSONB,
    "parent_discussion" JSONB,
    "completed_at" TIMESTAMP(6),
    "cancelled_at" TIMESTAMP(6),
    "cancel_reason" TEXT,
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" TIMESTAMP(6),

    CONSTRAINT "counseling_sessions_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "idx_counseling_org_branch_status" ON "counseling_sessions"("organization_id", "branch_id", "status");
CREATE INDEX IF NOT EXISTS "idx_counseling_lead_scheduled" ON "counseling_sessions"("lead_id", "scheduled_at");
CREATE INDEX IF NOT EXISTS "idx_counseling_counselor_status" ON "counseling_sessions"("counselor_id", "status", "scheduled_at");
CREATE INDEX IF NOT EXISTS "idx_counseling_scheduled_at" ON "counseling_sessions"("scheduled_at");

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_counseling_org') THEN
        ALTER TABLE "counseling_sessions" ADD CONSTRAINT "fk_counseling_org"
            FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE NO ACTION;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_counseling_branch') THEN
        ALTER TABLE "counseling_sessions" ADD CONSTRAINT "fk_counseling_branch"
            FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE CASCADE ON UPDATE NO ACTION;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_counseling_lead') THEN
        ALTER TABLE "counseling_sessions" ADD CONSTRAINT "fk_counseling_lead"
            FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE CASCADE ON UPDATE NO ACTION;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_counseling_counselor') THEN
        ALTER TABLE "counseling_sessions" ADD CONSTRAINT "fk_counseling_counselor"
            FOREIGN KEY ("counselor_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_counseling_created_by') THEN
        ALTER TABLE "counseling_sessions" ADD CONSTRAINT "fk_counseling_created_by"
            FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_counseling_completed_by') THEN
        ALTER TABLE "counseling_sessions" ADD CONSTRAINT "fk_counseling_completed_by"
            FOREIGN KEY ("completed_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION;
    END IF;
END $$;

-- 4. CreateTable lead_timeline_events
CREATE TABLE IF NOT EXISTS "lead_timeline_events" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "organization_id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,
    "lead_id" UUID NOT NULL,
    "user_id" UUID,
    "event_type" VARCHAR(80) NOT NULL DEFAULT 'NOTE',
    "title" VARCHAR(255) NOT NULL,
    "description" TEXT,
    "actor_name" VARCHAR(150),
    "actor_role" VARCHAR(100),
    "status" VARCHAR(50) NOT NULL DEFAULT 'Completed',
    "metadata" JSONB,
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lead_timeline_events_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "idx_timeline_org_branch" ON "lead_timeline_events"("organization_id", "branch_id");
CREATE INDEX IF NOT EXISTS "idx_timeline_lead_created" ON "lead_timeline_events"("lead_id", "created_at");

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_timeline_org') THEN
        ALTER TABLE "lead_timeline_events" ADD CONSTRAINT "fk_timeline_org"
            FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE NO ACTION;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_timeline_branch') THEN
        ALTER TABLE "lead_timeline_events" ADD CONSTRAINT "fk_timeline_branch"
            FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE CASCADE ON UPDATE NO ACTION;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_timeline_lead') THEN
        ALTER TABLE "lead_timeline_events" ADD CONSTRAINT "fk_timeline_lead"
            FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE CASCADE ON UPDATE NO ACTION;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_timeline_user') THEN
        ALTER TABLE "lead_timeline_events" ADD CONSTRAINT "fk_timeline_user"
            FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION;
    END IF;
END $$;
