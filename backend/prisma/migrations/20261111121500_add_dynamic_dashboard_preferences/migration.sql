-- Phase 2 Additive Migration: User Dashboard Preferences & Subscription Canonical Module Entitlements
-- Zero destructive operations; preserves all existing rows and legacy plans (module_entitlements = NULL).

-- AlterTable: Add nullable canonical module entitlements to subscription_plans
ALTER TABLE "subscription_plans" ADD COLUMN IF NOT EXISTS "module_entitlements" JSONB;

-- CreateTable: Persistent user dashboard layout and filter preferences
CREATE TABLE IF NOT EXISTS "user_dashboard_preferences" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "layout" JSONB NOT NULL DEFAULT '[]',
    "default_date_range" VARCHAR(50) NOT NULL DEFAULT 'this_month',
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_dashboard_preferences_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "user_dashboard_preferences_user_id_key" ON "user_dashboard_preferences"("user_id");
CREATE INDEX IF NOT EXISTS "idx_dashboard_pref_user" ON "user_dashboard_preferences"("user_id");

-- AddForeignKey
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_dashboard_pref_user') THEN
        ALTER TABLE "user_dashboard_preferences"
            ADD CONSTRAINT "fk_dashboard_pref_user"
            FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION;
    END IF;
END $$;

