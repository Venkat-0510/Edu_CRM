--
-- PostgreSQL database dump
--

\restrict JW7WczuCAQRWS6FahOoQaQDHQiLhiVKPXPnvZrD5hwnuPqRFNWAaRZcpZVDdDlm

-- Dumped from database version 18.4
-- Dumped by pg_dump version 18.4

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

ALTER TABLE IF EXISTS ONLY public.whatsapp_scheduled_messages DROP CONSTRAINT IF EXISTS whatsapp_scheduled_messages_execution_id_fkey;
ALTER TABLE IF EXISTS ONLY public.whatsapp_scheduled_messages DROP CONSTRAINT IF EXISTS whatsapp_scheduled_messages_automation_id_fkey;
ALTER TABLE IF EXISTS ONLY public.whatsapp_automation_logs DROP CONSTRAINT IF EXISTS whatsapp_automation_logs_automation_id_fkey;
ALTER TABLE IF EXISTS ONLY public.whatsapp_automation_executions DROP CONSTRAINT IF EXISTS whatsapp_automation_executions_automation_id_fkey;
ALTER TABLE IF EXISTS ONLY public.whatsapp_automation_conditions DROP CONSTRAINT IF EXISTS whatsapp_automation_conditions_automation_id_fkey;
ALTER TABLE IF EXISTS ONLY public.webhook_logs DROP CONSTRAINT IF EXISTS webhook_logs_organization_id_fkey;
ALTER TABLE IF EXISTS ONLY public.webhook_logs DROP CONSTRAINT IF EXISTS webhook_logs_integration_id_fkey;
ALTER TABLE IF EXISTS ONLY public.leads DROP CONSTRAINT IF EXISTS leads_organization_id_fkey;
ALTER TABLE IF EXISTS ONLY public.leads DROP CONSTRAINT IF EXISTS leads_created_by_fkey;
ALTER TABLE IF EXISTS ONLY public.leads DROP CONSTRAINT IF EXISTS leads_branch_id_fkey;
ALTER TABLE IF EXISTS ONLY public.lead_sources DROP CONSTRAINT IF EXISTS lead_sources_organization_id_fkey;
ALTER TABLE IF EXISTS ONLY public.lead_occurrences DROP CONSTRAINT IF EXISTS lead_occurrences_submitted_by_fkey;
ALTER TABLE IF EXISTS ONLY public.lead_occurrences DROP CONSTRAINT IF EXISTS lead_occurrences_primary_lead_id_fkey;
ALTER TABLE IF EXISTS ONLY public.lead_occurrences DROP CONSTRAINT IF EXISTS lead_occurrences_organization_id_fkey;
ALTER TABLE IF EXISTS ONLY public.lead_occurrences DROP CONSTRAINT IF EXISTS lead_occurrences_branch_id_fkey;
ALTER TABLE IF EXISTS ONLY public.lead_audit_logs DROP CONSTRAINT IF EXISTS lead_audit_logs_user_id_fkey;
ALTER TABLE IF EXISTS ONLY public.lead_audit_logs DROP CONSTRAINT IF EXISTS lead_audit_logs_organization_id_fkey;
ALTER TABLE IF EXISTS ONLY public.lead_audit_logs DROP CONSTRAINT IF EXISTS lead_audit_logs_branch_id_fkey;
ALTER TABLE IF EXISTS ONLY public.integrations DROP CONSTRAINT IF EXISTS integrations_organization_id_fkey;
ALTER TABLE IF EXISTS ONLY public.integrations DROP CONSTRAINT IF EXISTS integrations_branch_id_fkey;
ALTER TABLE IF EXISTS ONLY public.whatsapp_templates DROP CONSTRAINT IF EXISTS fk_whatsapp_template_org;
ALTER TABLE IF EXISTS ONLY public.whatsapp_templates DROP CONSTRAINT IF EXISTS fk_whatsapp_template_branch;
ALTER TABLE IF EXISTS ONLY public.whatsapp_opt_outs DROP CONSTRAINT IF EXISTS fk_whatsapp_opt_out_org;
ALTER TABLE IF EXISTS ONLY public.whatsapp_messages DROP CONSTRAINT IF EXISTS fk_whatsapp_message_branch;
ALTER TABLE IF EXISTS ONLY public.whatsapp_conversation_states DROP CONSTRAINT IF EXISTS fk_whatsapp_conv_state_org;
ALTER TABLE IF EXISTS ONLY public.whatsapp_conversation_states DROP CONSTRAINT IF EXISTS fk_whatsapp_conv_state_branch;
ALTER TABLE IF EXISTS ONLY public.users DROP CONSTRAINT IF EXISTS fk_user_permission_template;
ALTER TABLE IF EXISTS ONLY public.users DROP CONSTRAINT IF EXISTS fk_user_org;
ALTER TABLE IF EXISTS ONLY public.users DROP CONSTRAINT IF EXISTS fk_user_branch;
ALTER TABLE IF EXISTS ONLY public.lead_timeline_events DROP CONSTRAINT IF EXISTS fk_timeline_user;
ALTER TABLE IF EXISTS ONLY public.lead_timeline_events DROP CONSTRAINT IF EXISTS fk_timeline_org;
ALTER TABLE IF EXISTS ONLY public.lead_timeline_events DROP CONSTRAINT IF EXISTS fk_timeline_lead;
ALTER TABLE IF EXISTS ONLY public.lead_timeline_events DROP CONSTRAINT IF EXISTS fk_timeline_branch;
ALTER TABLE IF EXISTS ONLY public.subscriptions DROP CONSTRAINT IF EXISTS fk_subscription_plan;
ALTER TABLE IF EXISTS ONLY public.subscriptions DROP CONSTRAINT IF EXISTS fk_subscription_org;
ALTER TABLE IF EXISTS ONLY public.user_sessions DROP CONSTRAINT IF EXISTS fk_session_user;
ALTER TABLE IF EXISTS ONLY public.permissions DROP CONSTRAINT IF EXISTS fk_permission_module;
ALTER TABLE IF EXISTS ONLY public.notifications DROP CONSTRAINT IF EXISTS fk_notification_user;
ALTER TABLE IF EXISTS ONLY public.notifications DROP CONSTRAINT IF EXISTS fk_notification_org;
ALTER TABLE IF EXISTS ONLY public.notifications DROP CONSTRAINT IF EXISTS fk_notification_branch;
ALTER TABLE IF EXISTS ONLY public.leads DROP CONSTRAINT IF EXISTS fk_lead_assigned_user;
ALTER TABLE IF EXISTS ONLY public.leads DROP CONSTRAINT IF EXISTS fk_lead_assigned_telecaller;
ALTER TABLE IF EXISTS ONLY public.leads DROP CONSTRAINT IF EXISTS fk_lead_assigned_counselor;
ALTER TABLE IF EXISTS ONLY public.lead_followups DROP CONSTRAINT IF EXISTS fk_followup_rescheduled_from;
ALTER TABLE IF EXISTS ONLY public.lead_followups DROP CONSTRAINT IF EXISTS fk_followup_org;
ALTER TABLE IF EXISTS ONLY public.lead_followups DROP CONSTRAINT IF EXISTS fk_followup_lead;
ALTER TABLE IF EXISTS ONLY public.lead_followups DROP CONSTRAINT IF EXISTS fk_followup_created_by;
ALTER TABLE IF EXISTS ONLY public.lead_followups DROP CONSTRAINT IF EXISTS fk_followup_completed_by;
ALTER TABLE IF EXISTS ONLY public.lead_followups DROP CONSTRAINT IF EXISTS fk_followup_branch;
ALTER TABLE IF EXISTS ONLY public.lead_followups DROP CONSTRAINT IF EXISTS fk_followup_assigned_user;
ALTER TABLE IF EXISTS ONLY public.user_documents DROP CONSTRAINT IF EXISTS fk_document_user;
ALTER TABLE IF EXISTS ONLY public.user_dashboard_preferences DROP CONSTRAINT IF EXISTS fk_dashboard_pref_user;
ALTER TABLE IF EXISTS ONLY public.counseling_sessions DROP CONSTRAINT IF EXISTS fk_counseling_org;
ALTER TABLE IF EXISTS ONLY public.counseling_sessions DROP CONSTRAINT IF EXISTS fk_counseling_lead;
ALTER TABLE IF EXISTS ONLY public.counseling_sessions DROP CONSTRAINT IF EXISTS fk_counseling_created_by;
ALTER TABLE IF EXISTS ONLY public.counseling_sessions DROP CONSTRAINT IF EXISTS fk_counseling_counselor;
ALTER TABLE IF EXISTS ONLY public.counseling_sessions DROP CONSTRAINT IF EXISTS fk_counseling_completed_by;
ALTER TABLE IF EXISTS ONLY public.counseling_sessions DROP CONSTRAINT IF EXISTS fk_counseling_branch;
ALTER TABLE IF EXISTS ONLY public.broadcast_recipients DROP CONSTRAINT IF EXISTS fk_broadcast_recipient_org;
ALTER TABLE IF EXISTS ONLY public.broadcast_recipients DROP CONSTRAINT IF EXISTS fk_broadcast_recipient_campaign;
ALTER TABLE IF EXISTS ONLY public.broadcast_recipients DROP CONSTRAINT IF EXISTS fk_broadcast_recipient_branch;
ALTER TABLE IF EXISTS ONLY public.broadcast_campaigns DROP CONSTRAINT IF EXISTS fk_broadcast_campaign_user;
ALTER TABLE IF EXISTS ONLY public.broadcast_campaigns DROP CONSTRAINT IF EXISTS fk_broadcast_campaign_org;
ALTER TABLE IF EXISTS ONLY public.broadcast_campaigns DROP CONSTRAINT IF EXISTS fk_broadcast_campaign_branch;
ALTER TABLE IF EXISTS ONLY public.branches DROP CONSTRAINT IF EXISTS fk_branch_org;
ALTER TABLE IF EXISTS ONLY public.branch_integrations DROP CONSTRAINT IF EXISTS fk_branch_integration_branch;
ALTER TABLE IF EXISTS ONLY public.user_activity_logs DROP CONSTRAINT IF EXISTS fk_activity_user;
ALTER TABLE IF EXISTS ONLY public.api_keys DROP CONSTRAINT IF EXISTS api_keys_organization_id_fkey;
ALTER TABLE IF EXISTS ONLY public.api_keys DROP CONSTRAINT IF EXISTS api_keys_integration_id_fkey;
ALTER TABLE IF EXISTS ONLY public.api_keys DROP CONSTRAINT IF EXISTS api_keys_branch_id_fkey;
DROP INDEX IF EXISTS public.whatsapp_templates_meta_template_id_key;
DROP INDEX IF EXISTS public.whatsapp_scheduled_messages_idempotency_key_key;
DROP INDEX IF EXISTS public.users_employee_code_key;
DROP INDEX IF EXISTS public.users_email_key;
DROP INDEX IF EXISTS public.user_dashboard_preferences_user_id_key;
DROP INDEX IF EXISTS public.uniq_whatsapp_template_org_name_lang;
DROP INDEX IF EXISTS public.uniq_whatsapp_opt_out_org_phone;
DROP INDEX IF EXISTS public.uniq_whatsapp_conv_branch_phone;
DROP INDEX IF EXISTS public.uniq_lead_source_org_name;
DROP INDEX IF EXISTS public.uniq_branch_provider;
DROP INDEX IF EXISTS public.system_modules_name_key;
DROP INDEX IF EXISTS public.subscription_plans_name_key;
DROP INDEX IF EXISTS public.permissions_action_key_key;
DROP INDEX IF EXISTS public.permission_templates_name_key;
DROP INDEX IF EXISTS public.organizations_organization_code_key;
DROP INDEX IF EXISTS public.meta_template_id_key;
DROP INDEX IF EXISTS public.leads_lead_number_key;
DROP INDEX IF EXISTS public.idx_whatsapp_template_status;
DROP INDEX IF EXISTS public.idx_whatsapp_template_org;
DROP INDEX IF EXISTS public.idx_whatsapp_template_branch;
DROP INDEX IF EXISTS public.idx_whatsapp_opt_out_phone;
DROP INDEX IF EXISTS public.idx_whatsapp_message_status;
DROP INDEX IF EXISTS public.idx_whatsapp_message_phone;
DROP INDEX IF EXISTS public.idx_whatsapp_message_branch;
DROP INDEX IF EXISTS public.idx_whatsapp_conv_org;
DROP INDEX IF EXISTS public.idx_whatsapp_conv_branch;
DROP INDEX IF EXISTS public.idx_webhook_provider_event;
DROP INDEX IF EXISTS public.idx_webhook_log_org;
DROP INDEX IF EXISTS public.idx_wa_sched_org_status_time;
DROP INDEX IF EXISTS public.idx_wa_sched_auto;
DROP INDEX IF EXISTS public.idx_wa_auto_org_status;
DROP INDEX IF EXISTS public.idx_wa_auto_log_org_auto;
DROP INDEX IF EXISTS public.idx_wa_auto_exec_org_auto;
DROP INDEX IF EXISTS public.idx_wa_auto_cond_auto;
DROP INDEX IF EXISTS public.idx_wa_auto_category;
DROP INDEX IF EXISTS public.idx_wa_auto_branch;
DROP INDEX IF EXISTS public.idx_user_status;
DROP INDEX IF EXISTS public.idx_user_perm_template;
DROP INDEX IF EXISTS public.idx_user_org;
DROP INDEX IF EXISTS public.idx_user_branch;
DROP INDEX IF EXISTS public.idx_timeline_org_branch;
DROP INDEX IF EXISTS public.idx_timeline_lead_created;
DROP INDEX IF EXISTS public.idx_subscription_plan;
DROP INDEX IF EXISTS public.idx_subscription_org;
DROP INDEX IF EXISTS public.idx_session_user;
DROP INDEX IF EXISTS public.idx_permission_template_status;
DROP INDEX IF EXISTS public.idx_permission_status;
DROP INDEX IF EXISTS public.idx_permission_module;
DROP INDEX IF EXISTS public.idx_occurrence_user;
DROP INDEX IF EXISTS public.idx_occurrence_primary;
DROP INDEX IF EXISTS public.idx_occurrence_org_mobile;
DROP INDEX IF EXISTS public.idx_notification_user_status;
DROP INDEX IF EXISTS public.idx_notification_org;
DROP INDEX IF EXISTS public.idx_notification_created_at;
DROP INDEX IF EXISTS public.idx_notification_branch;
DROP INDEX IF EXISTS public.idx_master_category;
DROP INDEX IF EXISTS public.idx_master_branch;
DROP INDEX IF EXISTS public.idx_lead_source_status;
DROP INDEX IF EXISTS public.idx_lead_source_org;
DROP INDEX IF EXISTS public.idx_lead_org_mobile;
DROP INDEX IF EXISTS public.idx_lead_org_branch_status;
DROP INDEX IF EXISTS public.idx_lead_created_by;
DROP INDEX IF EXISTS public.idx_lead_branch;
DROP INDEX IF EXISTS public.idx_lead_assigned_user;
DROP INDEX IF EXISTS public.idx_lead_assigned_telecaller;
DROP INDEX IF EXISTS public.idx_lead_assigned_counselor;
DROP INDEX IF EXISTS public.idx_integration_provider;
DROP INDEX IF EXISTS public.idx_integration_org;
DROP INDEX IF EXISTS public.idx_integration_branch;
DROP INDEX IF EXISTS public.idx_followup_scheduled_at;
DROP INDEX IF EXISTS public.idx_followup_org_branch_status;
DROP INDEX IF EXISTS public.idx_followup_lead_scheduled;
DROP INDEX IF EXISTS public.idx_followup_assigned_status;
DROP INDEX IF EXISTS public.idx_document_user;
DROP INDEX IF EXISTS public.idx_dashboard_pref_user;
DROP INDEX IF EXISTS public.idx_crafzio_audit_org;
DROP INDEX IF EXISTS public.idx_counseling_scheduled_at;
DROP INDEX IF EXISTS public.idx_counseling_org_branch_status;
DROP INDEX IF EXISTS public.idx_counseling_lead_scheduled;
DROP INDEX IF EXISTS public.idx_counseling_counselor_status;
DROP INDEX IF EXISTS public.idx_broadcast_recipient_phone;
DROP INDEX IF EXISTS public.idx_broadcast_recipient_org;
DROP INDEX IF EXISTS public.idx_broadcast_recipient_msg_id;
DROP INDEX IF EXISTS public.idx_broadcast_recipient_camp_status;
DROP INDEX IF EXISTS public.idx_broadcast_campaign_status;
DROP INDEX IF EXISTS public.idx_broadcast_campaign_org;
DROP INDEX IF EXISTS public.idx_broadcast_campaign_created_at;
DROP INDEX IF EXISTS public.idx_broadcast_campaign_branch;
DROP INDEX IF EXISTS public.idx_branch_status;
DROP INDEX IF EXISTS public.idx_branch_org;
DROP INDEX IF EXISTS public.idx_branch_integration_org;
DROP INDEX IF EXISTS public.idx_branch_integration_branch;
DROP INDEX IF EXISTS public.idx_audit_user;
DROP INDEX IF EXISTS public.idx_audit_org;
DROP INDEX IF EXISTS public.idx_api_key_status;
DROP INDEX IF EXISTS public.idx_api_key_prefix;
DROP INDEX IF EXISTS public.idx_api_key_org;
DROP INDEX IF EXISTS public.idx_activity_user;
ALTER TABLE IF EXISTS ONLY public.whatsapp_templates DROP CONSTRAINT IF EXISTS whatsapp_templates_pkey;
ALTER TABLE IF EXISTS ONLY public.whatsapp_scheduled_messages DROP CONSTRAINT IF EXISTS whatsapp_scheduled_messages_pkey;
ALTER TABLE IF EXISTS ONLY public.whatsapp_opt_outs DROP CONSTRAINT IF EXISTS whatsapp_opt_outs_pkey;
ALTER TABLE IF EXISTS ONLY public.whatsapp_messages DROP CONSTRAINT IF EXISTS whatsapp_messages_pkey;
ALTER TABLE IF EXISTS ONLY public.whatsapp_conversation_states DROP CONSTRAINT IF EXISTS whatsapp_conversation_states_pkey;
ALTER TABLE IF EXISTS ONLY public.whatsapp_automations DROP CONSTRAINT IF EXISTS whatsapp_automations_pkey;
ALTER TABLE IF EXISTS ONLY public.whatsapp_automation_logs DROP CONSTRAINT IF EXISTS whatsapp_automation_logs_pkey;
ALTER TABLE IF EXISTS ONLY public.whatsapp_automation_executions DROP CONSTRAINT IF EXISTS whatsapp_automation_executions_pkey;
ALTER TABLE IF EXISTS ONLY public.whatsapp_automation_conditions DROP CONSTRAINT IF EXISTS whatsapp_automation_conditions_pkey;
ALTER TABLE IF EXISTS ONLY public.webhook_logs DROP CONSTRAINT IF EXISTS webhook_logs_pkey;
ALTER TABLE IF EXISTS ONLY public.users DROP CONSTRAINT IF EXISTS users_pkey;
ALTER TABLE IF EXISTS ONLY public.user_sessions DROP CONSTRAINT IF EXISTS user_sessions_pkey;
ALTER TABLE IF EXISTS ONLY public.user_documents DROP CONSTRAINT IF EXISTS user_documents_pkey;
ALTER TABLE IF EXISTS ONLY public.user_dashboard_preferences DROP CONSTRAINT IF EXISTS user_dashboard_preferences_pkey;
ALTER TABLE IF EXISTS ONLY public.user_activity_logs DROP CONSTRAINT IF EXISTS user_activity_logs_pkey;
ALTER TABLE IF EXISTS ONLY public.system_modules DROP CONSTRAINT IF EXISTS system_modules_pkey;
ALTER TABLE IF EXISTS ONLY public.subscriptions DROP CONSTRAINT IF EXISTS subscriptions_pkey;
ALTER TABLE IF EXISTS ONLY public.subscription_plans DROP CONSTRAINT IF EXISTS subscription_plans_pkey;
ALTER TABLE IF EXISTS ONLY public.permissions DROP CONSTRAINT IF EXISTS permissions_pkey;
ALTER TABLE IF EXISTS ONLY public.permission_templates DROP CONSTRAINT IF EXISTS permission_templates_pkey;
ALTER TABLE IF EXISTS ONLY public.organizations DROP CONSTRAINT IF EXISTS organizations_pkey;
ALTER TABLE IF EXISTS ONLY public.notifications DROP CONSTRAINT IF EXISTS notifications_pkey;
ALTER TABLE IF EXISTS ONLY public.master_records DROP CONSTRAINT IF EXISTS master_records_pkey;
ALTER TABLE IF EXISTS ONLY public.leads DROP CONSTRAINT IF EXISTS leads_pkey;
ALTER TABLE IF EXISTS ONLY public.lead_timeline_events DROP CONSTRAINT IF EXISTS lead_timeline_events_pkey;
ALTER TABLE IF EXISTS ONLY public.lead_sources DROP CONSTRAINT IF EXISTS lead_sources_pkey;
ALTER TABLE IF EXISTS ONLY public.lead_occurrences DROP CONSTRAINT IF EXISTS lead_occurrences_pkey;
ALTER TABLE IF EXISTS ONLY public.lead_followups DROP CONSTRAINT IF EXISTS lead_followups_pkey;
ALTER TABLE IF EXISTS ONLY public.lead_audit_logs DROP CONSTRAINT IF EXISTS lead_audit_logs_pkey;
ALTER TABLE IF EXISTS ONLY public.integrations DROP CONSTRAINT IF EXISTS integrations_pkey;
ALTER TABLE IF EXISTS ONLY public.crafzio_settings DROP CONSTRAINT IF EXISTS crafzio_settings_pkey;
ALTER TABLE IF EXISTS ONLY public.crafzio_audit_logs DROP CONSTRAINT IF EXISTS crafzio_audit_logs_pkey;
ALTER TABLE IF EXISTS ONLY public.counseling_sessions DROP CONSTRAINT IF EXISTS counseling_sessions_pkey;
ALTER TABLE IF EXISTS ONLY public.broadcast_recipients DROP CONSTRAINT IF EXISTS broadcast_recipients_pkey;
ALTER TABLE IF EXISTS ONLY public.broadcast_campaigns DROP CONSTRAINT IF EXISTS broadcast_campaigns_pkey;
ALTER TABLE IF EXISTS ONLY public.branches DROP CONSTRAINT IF EXISTS branches_pkey;
ALTER TABLE IF EXISTS ONLY public.branch_integrations DROP CONSTRAINT IF EXISTS branch_integrations_pkey;
ALTER TABLE IF EXISTS ONLY public.api_keys DROP CONSTRAINT IF EXISTS api_keys_pkey;
ALTER TABLE IF EXISTS ONLY public._prisma_migrations DROP CONSTRAINT IF EXISTS _prisma_migrations_pkey;
DROP TABLE IF EXISTS public.whatsapp_templates;
DROP TABLE IF EXISTS public.whatsapp_scheduled_messages;
DROP TABLE IF EXISTS public.whatsapp_opt_outs;
DROP TABLE IF EXISTS public.whatsapp_messages;
DROP TABLE IF EXISTS public.whatsapp_conversation_states;
DROP TABLE IF EXISTS public.whatsapp_automations;
DROP TABLE IF EXISTS public.whatsapp_automation_logs;
DROP TABLE IF EXISTS public.whatsapp_automation_executions;
DROP TABLE IF EXISTS public.whatsapp_automation_conditions;
DROP TABLE IF EXISTS public.webhook_logs;
DROP TABLE IF EXISTS public.users;
DROP TABLE IF EXISTS public.user_sessions;
DROP TABLE IF EXISTS public.user_documents;
DROP TABLE IF EXISTS public.user_dashboard_preferences;
DROP TABLE IF EXISTS public.user_activity_logs;
DROP TABLE IF EXISTS public.system_modules;
DROP TABLE IF EXISTS public.subscriptions;
DROP TABLE IF EXISTS public.subscription_plans;
DROP TABLE IF EXISTS public.permissions;
DROP TABLE IF EXISTS public.permission_templates;
DROP TABLE IF EXISTS public.organizations;
DROP TABLE IF EXISTS public.notifications;
DROP TABLE IF EXISTS public.master_records;
DROP TABLE IF EXISTS public.leads;
DROP TABLE IF EXISTS public.lead_timeline_events;
DROP TABLE IF EXISTS public.lead_sources;
DROP TABLE IF EXISTS public.lead_occurrences;
DROP TABLE IF EXISTS public.lead_followups;
DROP TABLE IF EXISTS public.lead_audit_logs;
DROP TABLE IF EXISTS public.integrations;
DROP TABLE IF EXISTS public.crafzio_settings;
DROP TABLE IF EXISTS public.crafzio_audit_logs;
DROP TABLE IF EXISTS public.counseling_sessions;
DROP TABLE IF EXISTS public.broadcast_recipients;
DROP TABLE IF EXISTS public.broadcast_campaigns;
DROP TABLE IF EXISTS public.branches;
DROP TABLE IF EXISTS public.branch_integrations;
DROP TABLE IF EXISTS public.api_keys;
DROP TABLE IF EXISTS public._prisma_migrations;
DROP TYPE IF EXISTS public."StatusEnum";
DROP TYPE IF EXISTS public."NotificationType";
DROP TYPE IF EXISTS public."NotificationStatus";
DROP TYPE IF EXISTS public."NotificationPriority";
DROP TYPE IF EXISTS public."NotificationChannel";
--
-- Name: NotificationChannel; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."NotificationChannel" AS ENUM (
    'IN_APP',
    'WHATSAPP',
    'EMAIL',
    'SMS'
);


--
-- Name: NotificationPriority; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."NotificationPriority" AS ENUM (
    'HIGH',
    'MEDIUM',
    'LOW'
);


--
-- Name: NotificationStatus; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."NotificationStatus" AS ENUM (
    'UNREAD',
    'READ',
    'ARCHIVED'
);


--
-- Name: NotificationType; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."NotificationType" AS ENUM (
    'INFO',
    'SUCCESS',
    'WARNING',
    'ERROR',
    'REMINDER',
    'ALERT'
);


--
-- Name: StatusEnum; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public."StatusEnum" AS ENUM (
    'ACTIVE',
    'INACTIVE',
    'DELETED'
);


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: _prisma_migrations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public._prisma_migrations (
    id character varying(36) NOT NULL,
    checksum character varying(64) NOT NULL,
    finished_at timestamp with time zone,
    migration_name character varying(255) NOT NULL,
    logs text,
    rolled_back_at timestamp with time zone,
    started_at timestamp with time zone DEFAULT now() NOT NULL,
    applied_steps_count integer DEFAULT 0 NOT NULL
);


--
-- Name: api_keys; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.api_keys (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid NOT NULL,
    branch_id uuid,
    integration_id uuid,
    name character varying(150) NOT NULL,
    key_prefix character varying(30) NOT NULL,
    key_hash character varying(255) NOT NULL,
    scopes character varying(50)[] DEFAULT ARRAY['lead:create'::character varying(50)],
    status public."StatusEnum" DEFAULT 'ACTIVE'::public."StatusEnum" NOT NULL,
    last_used_at timestamp(6) without time zone,
    expires_at timestamp(6) without time zone,
    created_by uuid,
    revoked_at timestamp(6) without time zone,
    revoked_by uuid,
    created_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: branch_integrations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.branch_integrations (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid NOT NULL,
    branch_id uuid NOT NULL,
    provider character varying(50) NOT NULL,
    phone_number_id character varying(100),
    whatsapp_business_account_id character varying(100),
    access_token text,
    verify_token character varying(255),
    webhook_secret character varying(255),
    app_id character varying(100),
    app_secret character varying(255),
    meta_business_id character varying(100),
    business_name character varying(255),
    status character varying(30) DEFAULT 'CONNECTED'::character varying NOT NULL,
    phone_number character varying(50),
    graph_api_version character varying(30) DEFAULT 'v24.0'::character varying,
    webhook_status character varying(30) DEFAULT 'ACTIVE'::character varying,
    token_created_at timestamp(6) without time zone,
    token_expiry timestamp(6) without time zone,
    last_api_sync timestamp(6) without time zone,
    created_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: branches; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.branches (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid NOT NULL,
    branch_code character varying(30) NOT NULL,
    branch_name character varying(255) NOT NULL,
    email character varying(255),
    mobile character varying(20),
    address_line1 text,
    address_line2 text,
    city character varying(100),
    state character varying(100),
    country character varying(100),
    pincode character varying(10),
    latitude numeric(10,8),
    longitude numeric(11,8),
    manager_name character varying(150),
    manager_mobile character varying(20),
    created_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    deleted_at timestamp(6) without time zone,
    created_by uuid,
    updated_by uuid,
    status public."StatusEnum" DEFAULT 'ACTIVE'::public."StatusEnum" NOT NULL,
    alternate_mobile character varying(20),
    courses_offered character varying(100)[],
    district character varying(100),
    google_map_url text,
    manager_email character varying(255),
    website character varying(255),
    weekly_holidays character varying(50)[],
    working_hours character varying(100),
    settings jsonb
);


--
-- Name: broadcast_campaigns; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.broadcast_campaigns (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid NOT NULL,
    branch_id uuid,
    name character varying(255) NOT NULL,
    description text,
    status character varying(50) DEFAULT 'DRAFT'::character varying NOT NULL,
    campaign_category character varying(50) DEFAULT 'MARKETING'::character varying NOT NULL,
    whatsapp_business_account_id character varying(100),
    phone_number_id character varying(100),
    template_id character varying(100) NOT NULL,
    template_name_snapshot character varying(150) NOT NULL,
    template_language character varying(20) DEFAULT 'en'::character varying NOT NULL,
    template_category_snapshot character varying(50),
    audience_filter jsonb,
    total_recipients integer DEFAULT 0 NOT NULL,
    queued_count integer DEFAULT 0 NOT NULL,
    sent_count integer DEFAULT 0 NOT NULL,
    delivered_count integer DEFAULT 0 NOT NULL,
    read_count integer DEFAULT 0 NOT NULL,
    failed_count integer DEFAULT 0 NOT NULL,
    cancelled_count integer DEFAULT 0 NOT NULL,
    created_by uuid,
    created_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    started_at timestamp(6) without time zone,
    completed_at timestamp(6) without time zone,
    scheduled_at timestamp(6) without time zone
);


--
-- Name: broadcast_recipients; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.broadcast_recipients (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    campaign_id uuid NOT NULL,
    organization_id uuid NOT NULL,
    branch_id uuid,
    contact_id character varying(100),
    phone_number character varying(50) NOT NULL,
    recipient_name character varying(150),
    consent_snapshot boolean DEFAULT true NOT NULL,
    status character varying(50) DEFAULT 'QUEUED'::character varying NOT NULL,
    rendered_template_parameters jsonb,
    whatsapp_message_id character varying(255),
    error_code character varying(100),
    error_message text,
    queued_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    submitted_at timestamp(6) without time zone,
    sent_at timestamp(6) without time zone,
    delivered_at timestamp(6) without time zone,
    read_at timestamp(6) without time zone,
    failed_at timestamp(6) without time zone,
    created_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: counseling_sessions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.counseling_sessions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    counseling_code character varying(50),
    organization_id uuid NOT NULL,
    branch_id uuid NOT NULL,
    lead_id uuid NOT NULL,
    counselor_id uuid,
    created_by uuid,
    completed_by uuid,
    scheduled_at timestamp(6) without time zone NOT NULL,
    scheduled_date character varying(30) NOT NULL,
    scheduled_time character varying(40),
    mode character varying(80) DEFAULT 'In-Person / Campus Visit'::character varying NOT NULL,
    interested_course character varying(150),
    status character varying(50) DEFAULT 'SCHEDULED'::character varying NOT NULL,
    outcome character varying(120),
    recommendation character varying(150),
    next_action character varying(120),
    counseling_notes jsonb,
    fee_discussion jsonb,
    academic_profile jsonb,
    parent_discussion jsonb,
    completed_at timestamp(6) without time zone,
    cancelled_at timestamp(6) without time zone,
    cancel_reason text,
    created_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    deleted_at timestamp(6) without time zone
);


--
-- Name: crafzio_audit_logs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.crafzio_audit_logs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    action character varying(150) NOT NULL,
    performed_by character varying(150) NOT NULL,
    organization_id uuid,
    organization_name character varying(255),
    details jsonb,
    ip_address character varying(50),
    status character varying(50) DEFAULT 'Success'::character varying NOT NULL,
    created_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: crafzio_settings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.crafzio_settings (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    platform_name character varying(255) DEFAULT 'Crafzio SaaS Platform'::character varying NOT NULL,
    company_name character varying(255) DEFAULT 'Crafzio Edutech'::character varying NOT NULL,
    support_email character varying(255) DEFAULT 'support@crafzio.com'::character varying NOT NULL,
    support_phone character varying(50) DEFAULT '+91 98765 43210'::character varying NOT NULL,
    default_currency character varying(10) DEFAULT 'INR'::character varying NOT NULL,
    default_timezone character varying(100) DEFAULT 'Asia/Kolkata'::character varying NOT NULL,
    default_trial_days integer DEFAULT 14 NOT NULL,
    auto_notify_expiry_days integer DEFAULT 30 NOT NULL,
    updated_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    login_brand_name character varying(100) DEFAULT 'TheCubeFactory'::character varying,
    login_sentence text DEFAULT 'Empowering institutions with unified student admissions, counselor telecalling, and multi-campus intelligence.'::text,
    login_svg_custom text,
    login_svg_type character varying(50) DEFAULT 'counselor_ok'::character varying,
    login_theme_color character varying(50) DEFAULT '#6b46c1'::character varying
);


--
-- Name: integrations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.integrations (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid NOT NULL,
    branch_id uuid,
    integration_type character varying(50) NOT NULL,
    provider character varying(50) NOT NULL,
    name character varying(150) NOT NULL,
    default_lead_source character varying(100) DEFAULT 'Website'::character varying,
    configuration jsonb,
    credentials_reference text,
    status public."StatusEnum" DEFAULT 'ACTIVE'::public."StatusEnum" NOT NULL,
    created_by uuid,
    updated_by uuid,
    created_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: lead_audit_logs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.lead_audit_logs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    organization_id uuid NOT NULL,
    branch_id uuid NOT NULL,
    action character varying(150) NOT NULL,
    lead_id uuid,
    details jsonb,
    ip_address character varying(50),
    user_agent text,
    created_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: lead_followups; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.lead_followups (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid NOT NULL,
    branch_id uuid NOT NULL,
    lead_id uuid NOT NULL,
    assigned_user_id uuid,
    created_by uuid,
    completed_by uuid,
    followup_code character varying(50),
    title character varying(255) DEFAULT 'Follow-up Call'::character varying NOT NULL,
    followup_type character varying(50) DEFAULT 'Phone Call'::character varying NOT NULL,
    priority character varying(30) DEFAULT 'Medium'::character varying NOT NULL,
    scheduled_at timestamp(6) without time zone NOT NULL,
    scheduled_date character varying(30) NOT NULL,
    scheduled_time character varying(50),
    status character varying(40) DEFAULT 'PENDING'::character varying NOT NULL,
    outcome character varying(120),
    next_action character varying(120),
    notes text,
    notes_log jsonb DEFAULT '[]'::jsonb NOT NULL,
    reschedule_count integer DEFAULT 0 NOT NULL,
    rescheduled_from_id uuid,
    completed_at timestamp(6) without time zone,
    cancelled_at timestamp(6) without time zone,
    cancel_reason text,
    created_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    deleted_at timestamp(6) without time zone
);


--
-- Name: lead_occurrences; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.lead_occurrences (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    primary_lead_id uuid NOT NULL,
    organization_id uuid NOT NULL,
    branch_id uuid NOT NULL,
    submitted_by uuid NOT NULL,
    mobile character varying(20) NOT NULL,
    lead_source character varying(50) DEFAULT 'REFERRAL'::character varying NOT NULL,
    submission_type character varying(30) DEFAULT 'DUPLICATE'::character varying NOT NULL,
    institution_name character varying(255),
    created_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: lead_sources; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.lead_sources (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid NOT NULL,
    name character varying(100) NOT NULL,
    code character varying(50),
    type character varying(30) DEFAULT 'CUSTOM'::character varying NOT NULL,
    description text,
    status public."StatusEnum" DEFAULT 'ACTIVE'::public."StatusEnum" NOT NULL,
    created_by uuid,
    updated_by uuid,
    created_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: lead_timeline_events; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.lead_timeline_events (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid NOT NULL,
    branch_id uuid NOT NULL,
    lead_id uuid NOT NULL,
    user_id uuid,
    event_type character varying(80) DEFAULT 'NOTE'::character varying NOT NULL,
    title character varying(255) NOT NULL,
    description text,
    actor_name character varying(150),
    actor_role character varying(100),
    status character varying(50) DEFAULT 'Completed'::character varying NOT NULL,
    metadata jsonb,
    created_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: leads; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.leads (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid NOT NULL,
    branch_id uuid NOT NULL,
    lead_number character varying(50) NOT NULL,
    first_name character varying(100) NOT NULL,
    last_name character varying(100),
    gender character varying(20),
    date_of_birth timestamp(6) without time zone,
    mobile character varying(20) NOT NULL,
    whatsapp character varying(20),
    email character varying(255),
    father_name character varying(150),
    mother_name character varying(150),
    guardian_mobile character varying(20),
    address text,
    city character varying(100),
    state character varying(100),
    pincode character varying(10),
    qualification character varying(100),
    passing_year character varying(20),
    percentage character varying(20),
    interested_course character varying(150) NOT NULL,
    preferred_branch character varying(150),
    preferred_batch character varying(100),
    remarks text,
    status character varying(50) DEFAULT 'Open'::character varying NOT NULL,
    lead_source character varying(50) DEFAULT 'REFERRAL'::character varying NOT NULL,
    created_by uuid NOT NULL,
    created_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    deleted_at timestamp(6) without time zone,
    assigned_user_id uuid,
    assigned_telecaller_id uuid,
    assigned_counselor_id uuid,
    assigned_at timestamp(6) without time zone
);


--
-- Name: master_records; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.master_records (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    category character varying(50) NOT NULL,
    name character varying(255),
    code character varying(100),
    branch character varying(150) DEFAULT 'All Branches'::character varying,
    status character varying(30) DEFAULT 'Active'::character varying NOT NULL,
    payload jsonb NOT NULL,
    created_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: notifications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.notifications (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid NOT NULL,
    branch_id uuid,
    user_id uuid NOT NULL,
    title character varying(255) NOT NULL,
    message text NOT NULL,
    notification_type public."NotificationType" DEFAULT 'INFO'::public."NotificationType" NOT NULL,
    priority public."NotificationPriority" DEFAULT 'MEDIUM'::public."NotificationPriority" NOT NULL,
    channel public."NotificationChannel" DEFAULT 'IN_APP'::public."NotificationChannel" NOT NULL,
    status public."NotificationStatus" DEFAULT 'UNREAD'::public."NotificationStatus" NOT NULL,
    related_entity character varying(100),
    entity_id character varying(100),
    action_url character varying(255),
    metadata jsonb,
    read_at timestamp(6) without time zone,
    sent_at timestamp(6) without time zone,
    created_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: organizations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.organizations (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_name character varying(255) NOT NULL,
    organization_code character varying(30) NOT NULL,
    email character varying(255),
    phone character varying(20),
    website character varying(255),
    address text,
    city character varying(100),
    state character varying(100),
    country character varying(100),
    pincode character varying(10),
    gst_number character varying(50),
    logo text,
    timezone character varying(100),
    status public."StatusEnum" DEFAULT 'ACTIVE'::public."StatusEnum" NOT NULL,
    created_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    deleted_at timestamp(6) without time zone
);


--
-- Name: permission_templates; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.permission_templates (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name character varying(150) NOT NULL,
    description text,
    color character varying(30) DEFAULT '#635BFF'::character varying,
    status public."StatusEnum" DEFAULT 'ACTIVE'::public."StatusEnum" NOT NULL,
    total_modules integer DEFAULT 0 NOT NULL,
    users_assigned integer DEFAULT 0 NOT NULL,
    created_by character varying(100),
    modules jsonb NOT NULL,
    created_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    deleted_at timestamp(6) without time zone
);


--
-- Name: permissions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.permissions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    module_id uuid NOT NULL,
    name character varying(150) NOT NULL,
    action_key character varying(150) NOT NULL,
    description text,
    is_default boolean DEFAULT false NOT NULL,
    status public."StatusEnum" DEFAULT 'ACTIVE'::public."StatusEnum" NOT NULL,
    created_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    deleted_at timestamp(6) without time zone
);


--
-- Name: subscription_plans; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.subscription_plans (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name character varying(100) NOT NULL,
    description text,
    billing_type character varying(50) DEFAULT 'Recurring'::character varying,
    price numeric(10,2) DEFAULT 0.00 NOT NULL,
    billing_cycle character varying(50) DEFAULT 'Annual'::character varying NOT NULL,
    max_branches integer DEFAULT 5 NOT NULL,
    max_users integer DEFAULT 50 NOT NULL,
    max_lead_entry_users integer DEFAULT 10 NOT NULL,
    max_leads integer DEFAULT 10000 NOT NULL,
    features character varying(255)[],
    status public."StatusEnum" DEFAULT 'ACTIVE'::public."StatusEnum" NOT NULL,
    created_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    deleted_at timestamp(6) without time zone,
    module_entitlements jsonb
);


--
-- Name: subscriptions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.subscriptions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid NOT NULL,
    plan_id uuid NOT NULL,
    start_date timestamp(6) without time zone NOT NULL,
    end_date timestamp(6) without time zone NOT NULL,
    amount numeric(10,2) DEFAULT 0.00 NOT NULL,
    billing_cycle character varying(50) DEFAULT 'Annual'::character varying NOT NULL,
    status character varying(50) DEFAULT 'ACTIVE'::character varying NOT NULL,
    created_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    deleted_at timestamp(6) without time zone
);


--
-- Name: system_modules; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.system_modules (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name character varying(100) NOT NULL,
    sub_text character varying(255),
    icon character varying(50),
    is_system boolean DEFAULT false NOT NULL,
    status public."StatusEnum" DEFAULT 'ACTIVE'::public."StatusEnum" NOT NULL,
    role_usage integer DEFAULT 0 NOT NULL,
    created_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    deleted_at timestamp(6) without time zone
);


--
-- Name: user_activity_logs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.user_activity_logs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    action character varying(150) NOT NULL,
    details text NOT NULL,
    ip_address character varying(50) NOT NULL,
    created_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: user_dashboard_preferences; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.user_dashboard_preferences (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    layout jsonb DEFAULT '[]'::jsonb NOT NULL,
    default_date_range character varying(50) DEFAULT 'this_month'::character varying NOT NULL,
    created_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: user_documents; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.user_documents (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    title character varying(255) NOT NULL,
    size character varying(50) NOT NULL,
    file_type character varying(20) NOT NULL,
    file_url text,
    uploaded_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: user_sessions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.user_sessions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    device character varying(255) NOT NULL,
    ip_address character varying(50) NOT NULL,
    location character varying(100) NOT NULL,
    login_time timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    is_current boolean DEFAULT false NOT NULL
);


--
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid NOT NULL,
    branch_id uuid,
    employee_code character varying(50) NOT NULL,
    first_name character varying(100) NOT NULL,
    last_name character varying(100) NOT NULL,
    mobile character varying(20) NOT NULL,
    email character varying(255) NOT NULL,
    password_hash character varying(255) NOT NULL,
    designation character varying(100),
    joining_date timestamp(6) without time zone,
    profile_photo character varying(255),
    last_login timestamp(6) without time zone,
    status public."StatusEnum" DEFAULT 'ACTIVE'::public."StatusEnum" NOT NULL,
    created_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    deleted_at timestamp(6) without time zone,
    custom_permissions jsonb,
    permission_template_id uuid,
    institution_name character varying(255)
);


--
-- Name: webhook_logs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.webhook_logs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid NOT NULL,
    integration_id uuid,
    provider character varying(50) NOT NULL,
    event_type character varying(100),
    request_id character varying(100),
    external_event_id character varying(255),
    payload jsonb,
    status character varying(30) DEFAULT 'SUCCESS'::character varying NOT NULL,
    error_message text,
    received_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    processed_at timestamp(6) without time zone
);


--
-- Name: whatsapp_automation_conditions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.whatsapp_automation_conditions (
    id uuid NOT NULL,
    automation_id uuid NOT NULL,
    group_index integer DEFAULT 0 NOT NULL,
    logical_operator character varying(10) DEFAULT 'AND'::character varying NOT NULL,
    field character varying(100) NOT NULL,
    operator character varying(40) NOT NULL,
    value character varying(255) NOT NULL,
    created_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: whatsapp_automation_executions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.whatsapp_automation_executions (
    id uuid NOT NULL,
    organization_id uuid NOT NULL,
    branch_id uuid,
    automation_id uuid NOT NULL,
    status character varying(30) DEFAULT 'QUEUED'::character varying NOT NULL,
    total_recipients integer DEFAULT 0 NOT NULL,
    sent_count integer DEFAULT 0 NOT NULL,
    failed_count integer DEFAULT 0 NOT NULL,
    started_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    completed_at timestamp(6) without time zone,
    error_summary text
);


--
-- Name: whatsapp_automation_logs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.whatsapp_automation_logs (
    id uuid NOT NULL,
    organization_id uuid NOT NULL,
    automation_id uuid NOT NULL,
    actor_id uuid,
    action character varying(60) NOT NULL,
    details jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: whatsapp_automations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.whatsapp_automations (
    id uuid NOT NULL,
    organization_id uuid NOT NULL,
    branch_id uuid,
    name character varying(180) NOT NULL,
    description text,
    category character varying(80) NOT NULL,
    trigger_type character varying(60) NOT NULL,
    trigger_event character varying(100),
    schedule_config jsonb DEFAULT '{}'::jsonb NOT NULL,
    template_id character varying(120),
    template_name character varying(150) NOT NULL,
    template_language character varying(20) DEFAULT 'en'::character varying NOT NULL,
    variable_mapping jsonb DEFAULT '{}'::jsonb NOT NULL,
    recipient_type character varying(50) DEFAULT 'LEAD_OR_STUDENT'::character varying NOT NULL,
    start_date timestamp(6) without time zone,
    end_date timestamp(6) without time zone,
    timezone character varying(60) DEFAULT 'Asia/Kolkata'::character varying NOT NULL,
    quiet_hours_start character varying(10),
    quiet_hours_end character varying(10),
    status character varying(30) DEFAULT 'ACTIVE'::character varying NOT NULL,
    next_execution_at timestamp(6) without time zone,
    last_execution_at timestamp(6) without time zone,
    messages_sent integer DEFAULT 0 NOT NULL,
    failed_messages integer DEFAULT 0 NOT NULL,
    created_by uuid,
    created_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: whatsapp_conversation_states; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.whatsapp_conversation_states (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid NOT NULL,
    branch_id uuid NOT NULL,
    phone_number character varying(50) NOT NULL,
    last_read_at timestamp(6) without time zone,
    last_message_at timestamp(6) without time zone,
    unread_count integer DEFAULT 0 NOT NULL,
    is_muted boolean DEFAULT false NOT NULL,
    is_blocked boolean DEFAULT false NOT NULL,
    created_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: whatsapp_messages; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.whatsapp_messages (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    branch_id uuid NOT NULL,
    lead_phone character varying(50) NOT NULL,
    sender character varying(20) NOT NULL,
    message_text text NOT NULL,
    message_id character varying(255),
    "timestamp" timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    created_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    media_type character varying(50),
    media_url text,
    media_filename character varying(255),
    media_mime_type character varying(100),
    meta_media_id character varying(100),
    delivery_status character varying(30),
    delivered_at timestamp(6) without time zone,
    read_at timestamp(6) without time zone,
    failed_at timestamp(6) without time zone,
    error_message text,
    sender_name character varying(150),
    raw_payload jsonb
);


--
-- Name: whatsapp_opt_outs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.whatsapp_opt_outs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid NOT NULL,
    phone_number character varying(50) NOT NULL,
    reason text,
    opted_out_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    source character varying(50) DEFAULT 'USER_REQUEST'::character varying NOT NULL
);


--
-- Name: whatsapp_scheduled_messages; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.whatsapp_scheduled_messages (
    id uuid NOT NULL,
    organization_id uuid NOT NULL,
    branch_id uuid,
    automation_id uuid NOT NULL,
    execution_id uuid,
    idempotency_key character varying(190) NOT NULL,
    recipient_phone character varying(40) NOT NULL,
    recipient_name character varying(150),
    entity_type character varying(50),
    entity_id character varying(100),
    template_name character varying(150) NOT NULL,
    resolved_variables jsonb DEFAULT '{}'::jsonb NOT NULL,
    scheduled_for timestamp(6) without time zone NOT NULL,
    sent_at timestamp(6) without time zone,
    status character varying(30) DEFAULT 'SCHEDULED'::character varying NOT NULL,
    whatsapp_message_id character varying(150),
    delivery_status character varying(40),
    retry_count integer DEFAULT 0 NOT NULL,
    error_message text,
    created_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: whatsapp_templates; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.whatsapp_templates (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid NOT NULL,
    branch_id uuid,
    name character varying(150) NOT NULL,
    meta_template_id character varying(100),
    category character varying(50) DEFAULT 'UTILITY'::character varying NOT NULL,
    language character varying(20) DEFAULT 'en'::character varying NOT NULL,
    status character varying(50) DEFAULT 'PENDING'::character varying NOT NULL,
    rejected_reason text,
    body_text text NOT NULL,
    header_type character varying(30),
    header_content text,
    footer_text character varying(255),
    buttons jsonb,
    variables jsonb,
    meta_components jsonb,
    meta_synced boolean DEFAULT false NOT NULL,
    last_synced_at timestamp(6) without time zone,
    created_by_id uuid,
    created_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Data for Name: _prisma_migrations; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public._prisma_migrations (id, checksum, finished_at, migration_name, logs, rolled_back_at, started_at, applied_steps_count) FROM stdin;
2cecff25-908d-47c2-ba4f-109239db6404	5bae8659abd0fa4e33142a7dac00ed6016ff48f7328c438ce5873c09af1b048e	2026-07-17 10:23:09.784968+05:30	20260717045309_init	\N	\N	2026-07-17 10:23:09.73923+05:30	1
c0010856-3d1c-4379-8a21-7cb91dafbd54	b552040189ba70549c9f0addf4f74defdcae46af3444b38c2cbd8ab4817da9b0	2026-07-17 11:23:41.825804+05:30	20260717055341_add_user	\N	\N	2026-07-17 11:23:41.788178+05:30	1
616c10bf-aa77-4b93-b5b1-b42a2b5edce2	b544308898885e12da061215ce2ce5276e59b3f315ae72d4af1443206c1f4607	2026-07-17 12:37:11.609605+05:30	20260717070711_add_missing_branch_fields	\N	\N	2026-07-17 12:37:11.5933+05:30	1
3922ed16-e818-4192-a880-738315d43b9b	6a96b056a60baab5a80d69628a203a6541f620d5cf4658c614b99dbd044f05fb	2026-07-17 13:14:43.505277+05:30	20260717074443_add_branch_settings_json	\N	\N	2026-07-17 13:14:43.487757+05:30	1
b68b6abd-98da-46e9-bcc4-a8c42cde5643	f64d52e333a1b7771aee1fd23603ea9c8d5dbcedd354823a7d02b5f28d5fc0be	2026-11-11 12:12:13.979414+05:30	20261024094200_add_broadcast_module		\N	2026-11-11 12:12:13.979414+05:30	0
b693f851-0bde-45ed-b6d3-f1152951e11d	056d7f33d27cedc98c8e43ceb35c94091580b75d82ec9c1c90704a8c4af83bac	2026-11-11 12:12:19.689922+05:30	20261111121500_add_dynamic_dashboard_preferences	\N	\N	2026-11-11 12:12:19.50545+05:30	1
feb39eb5-b729-4e3e-800c-9ec48059a54b	82d8dcf977f975009b7523b576bcd5cdb76e60113708fc25536c03831612f371	2026-11-11 17:34:23.587547+05:30	20261111160000_add_group_a_crm_persistence	\N	\N	2026-11-11 17:34:23.178292+05:30	1
96d885b9-10c2-4230-8ee5-87fb7eb77f96	696b3d547e5dc7e3ef396f4f75e685c2b11f8c2f18c957970ecb2fc386a6158d	2026-11-13 14:48:20.498364+05:30	20261112_whatsapp_roadmap_additive	\N	\N	2026-11-13 14:48:20.329962+05:30	1
\.


--
-- Data for Name: api_keys; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.api_keys (id, organization_id, branch_id, integration_id, name, key_prefix, key_hash, scopes, status, last_used_at, expires_at, created_by, revoked_at, revoked_by, created_at, updated_at) FROM stdin;
b7e8b516-85a4-4203-9574-894163a6f664	5be7f91b-bed9-41e4-8fac-2c1cbf81d1b3	\N	\N	Website Lead API Key	crm_live_0be4148	595202466b4f109873a1ee3e2d79eed5ef8bd8ac428aa6e42822e3660239bfa2	{lead:create}	INACTIVE	\N	2026-11-12 00:00:00	02c46c53-7a1b-46a6-85b3-c2087d604108	2026-11-22 18:13:24.731	02c46c53-7a1b-46a6-85b3-c2087d604108	2026-11-22 18:11:19.745	2026-11-22 18:13:24.733
\.


--
-- Data for Name: branch_integrations; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.branch_integrations (id, organization_id, branch_id, provider, phone_number_id, whatsapp_business_account_id, access_token, verify_token, webhook_secret, app_id, app_secret, meta_business_id, business_name, status, phone_number, graph_api_version, webhook_status, token_created_at, token_expiry, last_api_sync, created_at, updated_at) FROM stdin;
fb829b2f-6ab5-4ba9-9b4b-80cf36a2e0f6	5be7f91b-bed9-41e4-8fac-2c1cbf81d1b3	7f258702-b58d-4e7c-b08f-710c359250aa	whatsapp	1226587657206887	28075390038761079	enc:v1:xZK05HC0GXgetjp/:ZecEW1FuSlUp3qoMEPaxfQ==:ZPipNl3Kw5LIT6bFx/+zShYjOuuwZXGSevN4XMtBaVa4+LTGGqdZc9jvNzmqkQ/r5mQQhj+kfOjR5eIUbG5PntQPvJvEDXt5Hi6VwrXYdkzD3BTbxhN0Ejk3u+yTFRqOuIRTMsd0dN0LPmIU3PW0p22VAgshRDWS6a+mgiFzR2man21aKWJXQGE6jyTYSj2ulhMye1pqa1GTqTmHppA9Q1cVlEkBVzKDHNKBTxft/9kzTbp0unjXcu+N7JE2q+JxG5psxc0uA/o9eUHlg1J5Fw==	enc:v1:Il3FnqbtZBiDVprl:sYddq/CYlweSIYFdpymdsg==:J9YDytOHumhKUjHsUzJgpbKpXmqVxhcYfkgl	\N	1149554088250935	enc:v1:sS5S/6d4mA4lvAjJ:P/5RIlU+u0Y6nIN6ojCMug==:K3xht6j6aAr/wlImzTx3NKid4HHvW1WXhbXTyxWVwig=	1399940868679771	v-tech solutions	CONNECTED	9480817614	v24.0	ACTIVE	\N	\N	2026-11-13 08:01:22.443	2026-09-30 08:02:42.015	2026-11-13 08:01:22.447
\.


--
-- Data for Name: branches; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.branches (id, organization_id, branch_code, branch_name, email, mobile, address_line1, address_line2, city, state, country, pincode, latitude, longitude, manager_name, manager_mobile, created_at, updated_at, deleted_at, created_by, updated_by, status, alternate_mobile, courses_offered, district, google_map_url, manager_email, website, weekly_holidays, working_hours, settings) FROM stdin;
7f97645c-3139-4f3d-b213-f7d2c4305305	5be7f91b-bed9-41e4-8fac-2c1cbf81d1b3	VG1	VVFGC	vvfgc@gmail.com	9874563210	near puttanjineya swamy temple	\N	Tumkur	Karnataka	India	572102	\N	\N	Not Assigned	9874563210	2026-09-30 05:10:19.834	2026-09-30 05:21:52.184	\N	\N	\N	ACTIVE	\N	{}	\N	\N	vvfgc@gmail.com	vidyavahini.org	{}	\N	\N
d4c55123-12d7-4823-84a0-62e4aef67a31	5be7f91b-bed9-41e4-8fac-2c1cbf81d1b3	VG2	VSFGC	vsfgc@gmail.com	9874563211	\N	\N	Tumkur	Karnataka	India	\N	\N	\N	\N	\N	2026-09-30 05:46:57.769	2026-09-30 05:46:57.769	\N	\N	\N	ACTIVE	\N	\N	\N	\N	\N	\N	\N	\N	\N
7f258702-b58d-4e7c-b08f-710c359250aa	5be7f91b-bed9-41e4-8fac-2c1cbf81d1b3	VG3	V-TECH SOLUTIONS	vtech@gmail.com	9972448903	RD CROSS, ESHWAR N MAKAM BUILDING, ASHOKANAGAR, B H ROAD, TUMKUR	\N	Tumkur	Karnataka	India	572102	\N	\N	\N	\N	2026-09-30 07:56:05.115	2026-09-30 07:56:05.115	\N	\N	\N	ACTIVE	\N	{}	\N	\N	\N	\N	{}	\N	\N
\.


--
-- Data for Name: broadcast_campaigns; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.broadcast_campaigns (id, organization_id, branch_id, name, description, status, campaign_category, whatsapp_business_account_id, phone_number_id, template_id, template_name_snapshot, template_language, template_category_snapshot, audience_filter, total_recipients, queued_count, sent_count, delivered_count, read_count, failed_count, cancelled_count, created_by, created_at, updated_at, started_at, completed_at, scheduled_at) FROM stdin;
\.


--
-- Data for Name: broadcast_recipients; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.broadcast_recipients (id, campaign_id, organization_id, branch_id, contact_id, phone_number, recipient_name, consent_snapshot, status, rendered_template_parameters, whatsapp_message_id, error_code, error_message, queued_at, submitted_at, sent_at, delivered_at, read_at, failed_at, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: counseling_sessions; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.counseling_sessions (id, counseling_code, organization_id, branch_id, lead_id, counselor_id, created_by, completed_by, scheduled_at, scheduled_date, scheduled_time, mode, interested_course, status, outcome, recommendation, next_action, counseling_notes, fee_discussion, academic_profile, parent_discussion, completed_at, cancelled_at, cancel_reason, created_at, updated_at, deleted_at) FROM stdin;
\.


--
-- Data for Name: crafzio_audit_logs; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.crafzio_audit_logs (id, action, performed_by, organization_id, organization_name, details, ip_address, status, created_at) FROM stdin;
7749fe74-a2d5-4753-8681-b27ae9047f8a	Organization Onboarded	Crafzio Admin	5be7f91b-bed9-41e4-8fac-2c1cbf81d1b3	VIDYAVAHINI 	{"plan": "Enterprise", "branch": "Skipped (Optional)", "adminUser": "admin@vg.com"}	182.72.194.10	Success	2026-09-29 18:04:10.524
35f5897f-f3c4-4769-8f71-28b772c6e73e	Platform Settings Updated	Crafzio Admin	\N	\N	{"id": "101a3f7c-8ca2-4558-9d9f-54c8313f81a0", "updatedAt": "2026-09-29T09:55:51.039Z", "companyName": "Crafzio Edutech", "loginSvgType": "counselor_ok", "platformName": "Crafzio SaaS Platform", "supportEmail": "support@crafzio.com", "supportPhone": "+91 98765 43210", "loginSentence": "Empowering educational institutions with unified student admissions, counselor telecalling, and multi-campus intelligence.", "loginBrandName": "TheCubeFactory", "loginSvgCustom": "", "defaultCurrency": "INR", "defaultTimezone": "Asia/Kolkata", "loginThemeColor": "#5e4896", "defaultTrialDays": 14, "autoNotifyExpiryDays": 30}	182.72.194.10	Success	2026-11-23 14:08:41.466
0d71dc06-ad17-4c36-922a-4b3378807fd7	Platform Settings Updated	Crafzio Admin	\N	\N	{"id": "101a3f7c-8ca2-4558-9d9f-54c8313f81a0", "updatedAt": "2026-11-23T14:08:41.460Z", "companyName": "Crafzio Edutech", "loginSvgType": "counselor_ok", "platformName": "Crafzio SaaS Platform", "supportEmail": "support@crafzio.com", "supportPhone": "+91 98765 43210", "loginSentence": "Empowering educational institutions with unified student admissions, counselor telecalling, and multi-campus .", "loginBrandName": "TheCubeFactory", "loginSvgCustom": "", "defaultCurrency": "INR", "defaultTimezone": "Asia/Kolkata", "loginThemeColor": "#d3c2ff", "defaultTrialDays": 14, "autoNotifyExpiryDays": 30}	182.72.194.10	Success	2026-11-23 14:19:26.548
c4f02e6d-a86a-4e65-aee6-218f5c023840	Platform Settings Updated	Crafzio Admin	\N	\N	{"id": "101a3f7c-8ca2-4558-9d9f-54c8313f81a0", "updatedAt": "2026-11-23T14:08:41.460Z", "companyName": "Crafzio Edutech", "loginSvgType": "counselor_ok", "platformName": "Crafzio SaaS Platform", "supportEmail": "support@crafzio.com", "supportPhone": "+91 98765 43210", "loginSentence": "", "loginBrandName": "TheCubeFactory", "loginSvgCustom": "", "defaultCurrency": "INR", "defaultTimezone": "Asia/Kolkata", "loginThemeColor": "#9970ff", "defaultTrialDays": 14, "autoNotifyExpiryDays": 30}	182.72.194.10	Success	2026-11-23 14:20:09.676
1abfcd4d-2afc-4eff-b80e-882d770f5ed0	Platform Settings Updated	Crafzio Admin	\N	\N	{"id": "101a3f7c-8ca2-4558-9d9f-54c8313f81a0", "updatedAt": "2026-11-23T14:08:41.460Z", "companyName": "Crafzio Edutech", "loginSvgType": "counselor_ok", "platformName": "Crafzio SaaS Platform", "supportEmail": "support@crafzio.com", "supportPhone": "+91 98765 43210", "loginSentence": "", "loginBrandName": "TheCubeFactory", "loginSvgCustom": "", "defaultCurrency": "INR", "defaultTimezone": "Asia/Kolkata", "loginThemeColor": "#9970ff", "defaultTrialDays": 14, "autoNotifyExpiryDays": 30}	182.72.194.10	Success	2026-11-23 14:20:32.084
28ee1766-cd94-46cd-ae41-3e23e32ae521	Platform Settings Updated	Crafzio Admin	\N	\N	{"id": "101a3f7c-8ca2-4558-9d9f-54c8313f81a0", "updatedAt": "2026-11-23T14:08:41.460Z", "companyName": "Crafzio Edutech", "loginSvgType": "counselor_ok", "platformName": "Crafzio SaaS Platform", "supportEmail": "support@crafzio.com", "supportPhone": "+91 98765 43210", "loginSentence": "", "loginBrandName": "TheCubeFactory", "loginSvgCustom": "", "defaultCurrency": "INR", "defaultTimezone": "Asia/Kolkata", "loginThemeColor": "#4800ff", "defaultTrialDays": 14, "autoNotifyExpiryDays": 30}	182.72.194.10	Success	2026-11-23 14:21:48.382
b603cb01-6bf3-44fb-a749-aca67a203b32	Platform Settings Updated	Crafzio Admin	\N	\N	{"id": "101a3f7c-8ca2-4558-9d9f-54c8313f81a0", "updatedAt": "2026-11-23T14:21:48.373Z", "companyName": "Crafzio Edutech", "loginSvgType": "counselor_ok", "platformName": "Crafzio SaaS Platform", "supportEmail": "support@crafzio.com", "supportPhone": "+91 98765 43210", "loginSentence": "Empowering educational institutions with unified student admissions, counselor telecalling, and multi-campus intelligence.", "loginBrandName": "CRAFZIO", "loginSvgCustom": "", "defaultCurrency": "INR", "defaultTimezone": "Asia/Kolkata", "loginThemeColor": "#4800ff", "defaultTrialDays": 14, "autoNotifyExpiryDays": 30}	182.72.194.10	Success	2026-11-23 14:37:26.583
737c4f1b-d979-4e6c-9b6f-d7a5bbc6601b	Platform Settings Updated	Crafzio Admin	\N	\N	{"id": "101a3f7c-8ca2-4558-9d9f-54c8313f81a0", "updatedAt": "2026-11-23T14:21:48.373Z", "companyName": "Crafzio Edutech", "loginSvgType": "counselor_ok", "platformName": "Crafzio SaaS Platform", "supportEmail": "support@crafzio.com", "supportPhone": "+91 98765 43210", "loginSentence": "Empowering educational institutions with unified student admissions, counselor telecalling, and multi-campus intelligence.", "loginBrandName": "CRAFZIO", "loginSvgCustom": "", "defaultCurrency": "INR", "defaultTimezone": "Asia/Kolkata", "loginThemeColor": "#ff0019", "defaultTrialDays": 14, "autoNotifyExpiryDays": 30}	182.72.194.10	Success	2026-11-23 14:38:32.932
04fa6c8e-ee96-4966-99f5-6b5b9a78fe1d	Platform Settings Updated	Crafzio Admin	\N	\N	{"id": "101a3f7c-8ca2-4558-9d9f-54c8313f81a0", "updatedAt": "2026-11-23T14:21:48.373Z", "companyName": "Crafzio Edutech", "loginSvgType": "counselor_ok", "platformName": "Crafzio SaaS Platform", "supportEmail": "support@crafzio.com", "supportPhone": "+91 98765 43210", "loginSentence": "Empowering educational institutions with unified student admissions, counselor telecalling, and multi-campus intelligence.", "loginBrandName": "CRAFZIO", "loginSvgCustom": "", "defaultCurrency": "INR", "defaultTimezone": "Asia/Kolkata", "loginThemeColor": "#ffb8bf", "defaultTrialDays": 14, "autoNotifyExpiryDays": 30}	182.72.194.10	Success	2026-11-23 14:38:59.026
449689ed-4830-4d50-a6d3-f279363672b1	Platform Settings Updated	Crafzio Admin	\N	\N	{"id": "101a3f7c-8ca2-4558-9d9f-54c8313f81a0", "updatedAt": "2026-11-23T14:21:48.373Z", "companyName": "Crafzio Edutech", "loginSvgType": "counselor_ok", "platformName": "Crafzio SaaS Platform", "supportEmail": "support@crafzio.com", "supportPhone": "+91 98765 43210", "loginSentence": "Empowering educational institutions with unified student admissions, counselor telecalling, and multi-campus intelligence.", "loginBrandName": "CRAFZIO", "loginSvgCustom": "", "defaultCurrency": "INR", "defaultTimezone": "Asia/Kolkata", "loginThemeColor": "#6a55d3", "defaultTrialDays": 14, "autoNotifyExpiryDays": 30}	182.72.194.10	Success	2026-11-23 14:39:30.82
a1d6c0d7-2a1c-493e-9427-87b58bbc0831	Platform Settings Updated	Crafzio Admin	\N	\N	{"id": "101a3f7c-8ca2-4558-9d9f-54c8313f81a0", "updatedAt": "2026-11-23T14:39:30.816Z", "companyName": "Crafzio Edutech", "loginSvgType": "custom", "platformName": "Crafzio SaaS Platform", "supportEmail": "support@crafzio.com", "supportPhone": "+91 98765 43210", "loginSentence": "Empowering educational institutions with unified student admissions, counselor telecalling, and multi-campus intelligence.", "loginBrandName": "CRAFZIO", "loginSvgCustom": "https://vtech-crm-whatsapp-media.s3.ap-south-1.amazonaws.com/profiles/1795445492888-Gemini_Generated_Image_z5z7j4z5z7j4z5z7.png", "defaultCurrency": "INR", "defaultTimezone": "Asia/Kolkata", "loginThemeColor": "#6a55d3", "defaultTrialDays": 14, "autoNotifyExpiryDays": 30}	182.72.194.10	Success	2026-11-23 16:17:15.71
58485cf3-7d00-4d9e-b4e8-6c727c35a8c3	Platform Settings Updated	Crafzio Admin	\N	\N	{"id": "101a3f7c-8ca2-4558-9d9f-54c8313f81a0", "updatedAt": "2026-11-23T14:39:30.816Z", "companyName": "Crafzio Edutech", "loginSvgType": "custom", "platformName": "Crafzio SaaS Platform", "supportEmail": "support@crafzio.com", "supportPhone": "+91 98765 43210", "loginSentence": "Empowering educational institutions with unified student admissions, counselor telecalling, and multi-campus intelligence.", "loginBrandName": "CRAFZIO", "loginSvgCustom": "http://localhost:3001/api/v1/uploads/view?key=profiles%2F1795455814067-Purple%20CRM%20Support%20Counselor%20Illustration.webp", "defaultCurrency": "INR", "defaultTimezone": "Asia/Kolkata", "loginThemeColor": "#6a55d3", "defaultTrialDays": 14, "autoNotifyExpiryDays": 30}	182.72.194.10	Success	2026-11-23 17:43:40.488
9ec997c2-830d-4092-9667-847d99cf9fbe	Platform Settings Updated	Crafzio Admin	\N	\N	{"id": "101a3f7c-8ca2-4558-9d9f-54c8313f81a0", "updatedAt": "2026-11-23T17:43:40.474Z", "companyName": "Crafzio Edutech", "loginSvgType": "custom", "platformName": "Crafzio SaaS Platform", "supportEmail": "support@crafzio.com", "supportPhone": "+91 98765 43210", "loginSentence": "Empowering educational institutions with unified student admissions, counselor telecalling, and multi-campus intelligence.", "loginBrandName": "CRAFZIO", "loginSvgCustom": "http://localhost:3001/api/v1/uploads/view?key=profiles%2F1795455814067-Purple%20CRM%20Support%20Counselor%20Illustration.webp", "defaultCurrency": "INR", "defaultTimezone": "Asia/Kolkata", "loginThemeColor": "#3d1fd1", "defaultTrialDays": 14, "autoNotifyExpiryDays": 30}	182.72.194.10	Success	2026-11-23 18:05:19.752
c7c5ba90-85b4-41cc-912e-89a22d6e4e73	Platform Settings Updated	Crafzio Admin	\N	\N	{"id": "101a3f7c-8ca2-4558-9d9f-54c8313f81a0", "updatedAt": "2026-11-23T17:43:40.474Z", "companyName": "Crafzio Edutech", "loginSvgType": "counselor_ok", "platformName": "Crafzio SaaS Platform", "supportEmail": "support@crafzio.com", "supportPhone": "+91 98765 43210", "loginSentence": "Empowering educational institutions with unified student admissions, counselor telecalling, and multi-campus intelligence.", "loginBrandName": "CRAFZIO", "loginSvgCustom": "", "defaultCurrency": "INR", "defaultTimezone": "Asia/Kolkata", "loginThemeColor": "#3d1fd1", "defaultTrialDays": 14, "autoNotifyExpiryDays": 30}	182.72.194.10	Success	2026-11-23 18:24:23.359
785b1a04-73e0-40a0-a8fe-d651437928e3	Platform Settings Updated	Crafzio Admin	\N	\N	{"id": "101a3f7c-8ca2-4558-9d9f-54c8313f81a0", "updatedAt": "2026-11-23T17:43:40.474Z", "companyName": "Crafzio Edutech", "loginSvgType": "custom", "platformName": "Crafzio SaaS Platform", "supportEmail": "support@crafzio.com", "supportPhone": "+91 98765 43210", "loginSentence": "Empowering educational institutions with unified student admissions, counselor telecalling, and multi-campus intelligence.", "loginBrandName": "CRAFZIO", "loginSvgCustom": "http://localhost:3001/api/v1/uploads/view?key=profiles%2F1795458718245-Purple_CRM_Support_Counselor_Illustration-removebg-preview.png", "defaultCurrency": "INR", "defaultTimezone": "Asia/Kolkata", "loginThemeColor": "#3d1fd1", "defaultTrialDays": 14, "autoNotifyExpiryDays": 30}	182.72.194.10	Success	2026-11-23 18:32:03.331
d5b967cb-11aa-4712-b3b8-bbe302d3dfe9	Platform Settings Updated	Crafzio Admin	\N	\N	{"id": "101a3f7c-8ca2-4558-9d9f-54c8313f81a0", "updatedAt": "2026-11-23T17:43:40.474Z", "companyName": "Crafzio Edutech", "loginSvgType": "custom", "platformName": "Crafzio SaaS Platform", "supportEmail": "support@crafzio.com", "supportPhone": "+91 98765 43210", "loginSentence": "Empowering educational institutions with unified student admissions, counselor telecalling, and multi-campus intelligence.", "loginBrandName": "CRAFZIO", "loginSvgCustom": "http://localhost:3001/api/v1/uploads/view?key=profiles%2F1795458718245-Purple_CRM_Support_Counselor_Illustration-removebg-preview.png", "defaultCurrency": "INR", "defaultTimezone": "Asia/Kolkata", "loginThemeColor": "#266af2", "defaultTrialDays": 14, "autoNotifyExpiryDays": 30}	182.72.194.10	Success	2026-11-23 18:34:16.664
6ea1e5e1-479f-4f5c-ba03-7520635edca5	Platform Settings Updated	Crafzio Admin	\N	\N	{"id": "101a3f7c-8ca2-4558-9d9f-54c8313f81a0", "updatedAt": "2026-11-23T17:43:40.474Z", "companyName": "Crafzio Edutech", "loginSvgType": "custom", "platformName": "Crafzio SaaS Platform", "supportEmail": "support@crafzio.com", "supportPhone": "+91 98765 43210", "loginSentence": "Empowering educational institutions with unified student admissions, counselor telecalling, and multi-campus intelligence.", "loginBrandName": "CRAFZIO", "loginSvgCustom": "<a href=\\"https://storyset.com/education\\">Education illustrations by Storyset</a>", "defaultCurrency": "INR", "defaultTimezone": "Asia/Kolkata", "loginThemeColor": "#266af2", "defaultTrialDays": 14, "autoNotifyExpiryDays": 30}	182.72.194.10	Success	2026-11-23 18:43:27.569
a311934f-3749-441f-9649-ac5d014a9aac	Platform Settings Updated	Crafzio Admin	\N	\N	{"id": "101a3f7c-8ca2-4558-9d9f-54c8313f81a0", "updatedAt": "2026-11-23T17:43:40.474Z", "companyName": "Crafzio Edutech", "loginSvgType": "custom", "platformName": "Crafzio SaaS Platform", "supportEmail": "support@crafzio.com", "supportPhone": "+91 98765 43210", "loginSentence": "Empowering educational institutions with unified student admissions, counselor telecalling, and multi-campus intelligence.", "loginBrandName": "CRAFZIO", "loginSvgCustom": "http://localhost:3001/api/v1/uploads/view?key=profiles%2F1795459446866-Kids%20Studying%20from%20Home-rafiki.png", "defaultCurrency": "INR", "defaultTimezone": "Asia/Kolkata", "loginThemeColor": "#266af2", "defaultTrialDays": 14, "autoNotifyExpiryDays": 30}	182.72.194.10	Success	2026-11-23 18:44:11.722
70069de6-2cfc-4c85-9293-bef1d3dfd713	Platform Settings Updated	Crafzio Admin	\N	\N	{"id": "101a3f7c-8ca2-4558-9d9f-54c8313f81a0", "updatedAt": "2026-11-23T18:44:11.711Z", "companyName": "Crafzio Edutech", "loginSvgType": "custom", "platformName": "Crafzio SaaS Platform", "supportEmail": "support@crafzio.com", "supportPhone": "+91 98765 43210", "loginSentence": "Empowering educational institutions with unified student admissions, counselor telecalling, and multi-campus intelligence.", "loginBrandName": "CRAFZIO", "loginSvgCustom": "http://localhost:3001/api/v1/uploads/view?key=profiles%2F1795495523504-Data%20extraction.gif", "defaultCurrency": "INR", "defaultTimezone": "Asia/Kolkata", "loginThemeColor": "#266af2", "defaultTrialDays": 14, "autoNotifyExpiryDays": 30}	182.72.194.10	Success	2026-11-24 04:45:30.423
f8943a02-1111-4e3b-9321-433d9fdc26af	External API Connector Created	Crafzio Admin	\N	\N	{"connectorId": "c4a8b9b0-df41-4308-8907-49bc0fc97420", "endpointUrl": "https://jsonplaceholder.typicode.com/users", "organizationId": "5be7f91b-bed9-41e4-8fac-2c1cbf81d1b3"}	182.72.194.10	Success	2026-11-24 17:19:41.624
940f3b2c-9354-4eb1-9a18-8e0b259cf578	External API Sync Completed	Crafzio Admin	\N	\N	{"syncedAt": "2026-11-24T17:19:42.578Z", "connectorId": "c4a8b9b0-df41-4308-8907-49bc0fc97420", "totalErrors": 0, "sampleErrors": [], "totalCreated": 10, "totalFetched": 10, "totalDuplicates": 0}	182.72.194.10	Success	2026-11-24 17:19:42.605
8ae2b3da-1004-4671-a9bf-64b72f545d3e	External API Connector Deleted	Crafzio Admin	\N	\N	{"name": "Vidyavahini Portal Inbound Inquiries", "connectorId": "c4a8b9b0-df41-4308-8907-49bc0fc97420"}	182.72.194.10	Success	2026-11-24 17:19:42.666
8c15cd2b-4f51-4125-a981-23b95781928e	Platform Settings Updated	Crafzio Admin	\N	\N	{"id": "101a3f7c-8ca2-4558-9d9f-54c8313f81a0", "updatedAt": "2026-11-24T05:08:20.487Z", "companyName": "Crafzio Edutech", "loginSvgType": "custom", "platformName": "Crafzio SaaS Platform", "supportEmail": "support@crafzio.com", "supportPhone": "+91 98765 43210", "loginSentence": "Empowering educational institutions with unified student admissions, counselor telecalling, and multi-campus intelligence.", "loginBrandName": "CRAFZIO", "loginSvgCustom": "/images/data_extraction_4k.gif", "defaultCurrency": "INR", "defaultTimezone": "Asia/Kolkata", "loginThemeColor": "#0052f5", "defaultTrialDays": 14, "autoNotifyExpiryDays": 30}	182.72.194.10	Success	2026-11-25 04:50:44.51
\.


--
-- Data for Name: crafzio_settings; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.crafzio_settings (id, platform_name, company_name, support_email, support_phone, default_currency, default_timezone, default_trial_days, auto_notify_expiry_days, updated_at, login_brand_name, login_sentence, login_svg_custom, login_svg_type, login_theme_color) FROM stdin;
101a3f7c-8ca2-4558-9d9f-54c8313f81a0	Crafzio SaaS Platform	Crafzio Edutech	support@crafzio.com	+91 98765 43210	INR	Asia/Kolkata	14	30	2026-11-25 04:50:44.49	CRAFZIO	Empowering educational institutions with unified student admissions, counselor telecalling, and multi-campus intelligence.	/images/data_extraction_4k.gif	custom	#0052f5
\.


--
-- Data for Name: integrations; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.integrations (id, organization_id, branch_id, integration_type, provider, name, default_lead_source, configuration, credentials_reference, status, created_by, updated_by, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: lead_audit_logs; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.lead_audit_logs (id, user_id, organization_id, branch_id, action, lead_id, details, ip_address, user_agent, created_at) FROM stdin;
\.


--
-- Data for Name: lead_followups; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.lead_followups (id, organization_id, branch_id, lead_id, assigned_user_id, created_by, completed_by, followup_code, title, followup_type, priority, scheduled_at, scheduled_date, scheduled_time, status, outcome, next_action, notes, notes_log, reschedule_count, rescheduled_from_id, completed_at, cancelled_at, cancel_reason, created_at, updated_at, deleted_at) FROM stdin;
\.


--
-- Data for Name: lead_occurrences; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.lead_occurrences (id, primary_lead_id, organization_id, branch_id, submitted_by, mobile, lead_source, submission_type, institution_name, created_at) FROM stdin;
\.


--
-- Data for Name: lead_sources; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.lead_sources (id, organization_id, name, code, type, description, status, created_by, updated_by, created_at, updated_at) FROM stdin;
094d61d8-c7a3-4833-a609-f9f158757e5a	5be7f91b-bed9-41e4-8fac-2c1cbf81d1b3	Website	WEBSITE	SYSTEM	Leads submitted via online website enquiry form	ACTIVE	\N	\N	2026-10-01 11:35:26.043	2026-10-01 11:35:26.043
27fcec8a-a0bf-45cd-b5eb-4348b8322210	5be7f91b-bed9-41e4-8fac-2c1cbf81d1b3	Facebook	FACEBOOK	SYSTEM	Leads from Facebook Lead Generation Ads	ACTIVE	\N	\N	2026-10-01 11:35:26.091	2026-10-01 11:35:26.091
f23edeb6-1623-4ffa-afe2-02c03f133fc1	5be7f91b-bed9-41e4-8fac-2c1cbf81d1b3	WhatsApp	WHATSAPP	SYSTEM	Inbound chat enquiries from WhatsApp	ACTIVE	\N	\N	2026-10-01 11:35:26.108	2026-10-01 11:35:26.108
fa39f63a-0eaf-4529-8ec7-62aa4028de68	5be7f91b-bed9-41e4-8fac-2c1cbf81d1b3	Walk-in	WALK-IN	SYSTEM	Physical campus walk-in student visits	ACTIVE	\N	\N	2026-10-01 11:35:26.117	2026-10-01 11:35:26.117
95a9869a-0101-4eb3-80ee-27e815bebac7	5be7f91b-bed9-41e4-8fac-2c1cbf81d1b3	Referral	REFERRAL	SYSTEM	Student or alumni referral	ACTIVE	\N	\N	2026-10-01 11:35:26.127	2026-10-01 11:35:26.127
c681d668-f77a-47f4-9e31-4004d555165c	5be7f91b-bed9-41e4-8fac-2c1cbf81d1b3	Phone	PHONE	SYSTEM	Inbound phone calls	ACTIVE	\N	\N	2026-10-01 11:35:26.138	2026-10-01 11:35:26.138
0d8a8b27-10f7-4a83-b89d-989b1994e5bf	5be7f91b-bed9-41e4-8fac-2c1cbf81d1b3	Manual Entry	MANUAL_ENTRY	SYSTEM	Direct CRM manual lead entry	ACTIVE	\N	\N	2026-10-01 11:35:26.154	2026-10-01 11:35:26.154
37dc821d-5c31-463c-b42f-364ddbc230b7	5be7f91b-bed9-41e4-8fac-2c1cbf81d1b3	Google Ads	GOOGLE_ADS	SYSTEM	Leads from Google Search & Display Ads	ACTIVE	\N	02c46c53-7a1b-46a6-85b3-c2087d604108	2026-10-01 11:35:26.1	2026-11-24 18:19:03.092
78c4e956-4735-42bc-a15c-267414ed272b	5be7f91b-bed9-41e4-8fac-2c1cbf81d1b3	Excel Import	EXCEL_IMPORT	SYSTEM	Bulk Excel/CSV data import	ACTIVE	\N	02c46c53-7a1b-46a6-85b3-c2087d604108	2026-10-01 11:35:26.147	2026-11-25 05:26:39.97
\.


--
-- Data for Name: lead_timeline_events; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.lead_timeline_events (id, organization_id, branch_id, lead_id, user_id, event_type, title, description, actor_name, actor_role, status, metadata, created_at) FROM stdin;
\.


--
-- Data for Name: leads; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.leads (id, organization_id, branch_id, lead_number, first_name, last_name, gender, date_of_birth, mobile, whatsapp, email, father_name, mother_name, guardian_mobile, address, city, state, pincode, qualification, passing_year, percentage, interested_course, preferred_branch, preferred_batch, remarks, status, lead_source, created_by, created_at, updated_at, deleted_at, assigned_user_id, assigned_telecaller_id, assigned_counselor_id, assigned_at) FROM stdin;
\.


--
-- Data for Name: master_records; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.master_records (id, category, name, code, branch, status, payload, created_at, updated_at) FROM stdin;
817ccaa4-b2a2-440b-acca-ecf8724f233a	fee-structures	2026-27	\N	V-TECH SOLUTIONS	Active	{"branch": "V-TECH SOLUTIONS", "course": "DBMS and SQL", "status": "Active", "feeItems": [{"id": "fi-3", "name": "Examination Fee", "amount": 10000}], "totalFee": 10000, "academicYear": "2026-27", "installments": [{"id": "inst-1793731236444", "name": "Full Program Payment (100%)", "amount": 10000, "dueDate": "2026-06-15"}]}	2026-11-03 18:40:39.622	2026-11-03 18:40:39.622
3ff08b6e-5c68-4a54-8e60-dd1ab80d2b2a	fee-structures	C Programming	\N	V-TECH SOLUTIONS	Active	{"branch": "V-TECH SOLUTIONS", "course": "C Programming", "status": "Active", "feeItems": [], "totalFee": 5000, "academicYear": "", "installments": []}	2026-11-09 13:26:29.116	2026-11-09 13:26:29.116
551e040b-6714-43fc-b5de-0bac5774142c	lead-sources	Website	\N	V-TECH SOLUTIONS	Active	{"code": null, "name": "Website", "branch": "V-TECH SOLUTIONS", "status": "Active", "sourceType": "Digital Marketing", "description": "Leads from website form."}	2026-12-15 07:14:41.066	2026-12-15 07:15:07.374
9b59553f-0077-4541-8b73-f00022f76048	lead-sources	WhatsApp	\N	V-TECH SOLUTIONS	Active	{"name": "WhatsApp", "branch": "V-TECH SOLUTIONS", "status": "Active", "sourceType": "Digital Marketing", "description": "Direct WhatsApp enquiries"}	2026-12-15 07:15:29.923	2026-12-15 07:15:29.923
9bb450db-b15a-4e44-8e0e-93d3d8d377af	templates	welcome	\N	V-TECH SOLUTIONS	Active	{"name": "welcome", "branch": "V-TECH SOLUTIONS", "status": "Active", "channel": "WhatsApp", "content": "Hello {{student_name}},\\n\\nYour admission for {{course_name}} has been confirmed.", "subject": ""}	2026-12-15 07:16:31.185	2026-12-15 07:16:31.185
18cb707f-c2c2-4d4c-aa56-71e5680b253b	academic-years	2026-27	\N	V-TECH SOLUTIONS	ACTIVE	{"branch": "V-TECH SOLUTIONS", "course": "", "status": "ACTIVE", "endDate": "2027-11-17", "isCurrent": true, "startDate": "2026-11-05", "academicYear": "2026-27"}	2026-11-05 09:31:41.516	2026-11-05 09:31:41.516
e7db4947-4388-4abe-91b4-28402a03abf1	lead-sources	Referal	\N	V-TECH SOLUTIONS	Active	{"name": "Referal", "branch": "V-TECH SOLUTIONS", "status": "Active", "sourceType": "Referral", "description": ""}	2026-12-15 07:35:50.679	2026-12-15 07:35:50.679
9a71cf47-9ca8-49c4-9764-cf5ca442c042	fee-structures	2026-27	\N	V-TECH SOLUTIONS	Active	{"branch": "V-TECH SOLUTIONS", "course": "B.Com", "status": "Active", "feeItems": [], "totalFee": 200000, "programType": "Undergraduate (UG)", "academicYear": "2026-27", "installments": [{"id": "inst-1793871143867-1", "name": "1st Installment (40%)", "amount": 80000, "dueDate": "2026-06-15"}, {"id": "inst-1793871143867-2", "name": "2nd Installment (30%)", "amount": 60000, "dueDate": "2026-10-15"}, {"id": "inst-1793871143867-3", "name": "3rd Installment (30%)", "amount": 60000, "dueDate": "2027-02-15"}], "specialization": "AI for International Finance"}	2026-11-05 09:32:27.167	2026-11-05 09:32:27.167
b28e7dd3-51ef-4ed0-ab08-7645b8377c02	courses	M.Com	MCOM	V-TECH SOLUTIONS	Active	{"code": "MCOM", "name": "M.Com", "branch": "V-TECH SOLUTIONS", "status": "Active", "duration": "2 Years", "description": "Master of Commerce", "programType": "Postgraduate (PG)"}	2026-10-30 07:59:02.777	2026-10-30 07:59:02.777
2833fc74-dbc0-4bed-a3d7-236323463b4f	program-types	Undergraduate (UG)	UG	V-TECH SOLUTIONS	Active	{"code": "UG", "name": "Undergraduate (UG)", "level": "Bachelor Degree", "branch": "V-TECH SOLUTIONS", "status": "Active", "description": "Undergraduate degree programs"}	2026-10-30 07:59:02.747	2026-10-31 09:45:53.541
2d0a127b-42c6-475c-b859-6610d2addd92	fee-structures	2026-27	\N	V-TECH SOLUTIONS	Active	{"branch": "V-TECH SOLUTIONS", "course": "BCA", "status": "Active", "feeItems": [], "totalFee": 150000, "programType": "Undergraduate (UG)", "academicYear": "2026-27", "installments": [{"id": "inst-1793871643222-1", "name": "1st Installment (40%)", "amount": 60000, "dueDate": "2026-06-15"}, {"id": "inst-1793871643222-2", "name": "2nd Installment (30%)", "amount": 45000, "dueDate": "2026-10-15"}, {"id": "inst-1793871643222-3", "name": "3rd Installment (30%)", "amount": 45000, "dueDate": "2027-02-15"}], "specialization": ""}	2026-11-05 09:40:46.93	2026-11-05 09:40:46.93
aa2429de-4ba5-4f34-a1f1-6095be1fd36b	program-types	Postgraduate (PG)	PG	V-TECH SOLUTIONS	Active	{"code": "PG", "name": "Postgraduate (PG)", "level": "Master Degree", "branch": "V-TECH SOLUTIONS", "status": "Active", "description": "Postgraduate master degree programs"}	2026-10-30 07:59:02.764	2026-11-30 07:41:59.525
9d6801ae-39c4-4d26-a3ed-c888f62f873b	lead-sources	Bulk Import	\N	V-TECH SOLUTIONS	Active	{"code": null, "name": "Bulk Import", "type": "Offline", "branch": "V-TECH SOLUTIONS", "status": "Active", "sourceType": "Offline", "description": ""}	2026-12-15 07:02:00.917	2026-12-15 07:05:17.743
3931335c-c521-4851-b026-be135024b332	program-types	Vocational Courses	VOC	V-TECH SOLUTIONS	Active	{"code": "VOC", "name": "Vocational Courses", "level": "Certification / Vocational", "branch": "V-TECH SOLUTIONS", "status": "Active", "description": "Short-term practical skill & IT certifications"}	2026-10-30 07:59:02.766	2026-10-30 07:59:02.766
cd74cdf1-ef0f-4885-92c6-b456e54e052d	courses	BBA	BBA	V-TECH SOLUTIONS	Active	{"code": "BBA", "name": "BBA", "branch": "V-TECH SOLUTIONS", "status": "Active", "duration": "3 Years", "description": "Bachelor of Business Administration", "programType": "Undergraduate (UG)"}	2026-10-30 07:59:02.768	2026-10-30 07:59:02.768
a80bf50d-cedf-4e1d-9e36-9fd9a354d0a0	courses	BCA	BCA	V-TECH SOLUTIONS	Active	{"code": "BCA", "name": "BCA", "branch": "V-TECH SOLUTIONS", "status": "Active", "duration": "3 Years", "description": "Bachelor of Computer Applications", "programType": "Undergraduate (UG)"}	2026-10-30 07:59:02.77	2026-10-30 07:59:02.77
5b103c08-6e75-4398-aff6-fb9d6a80beca	courses	B.Com	BCOM	V-TECH SOLUTIONS	Active	{"code": "BCOM", "name": "B.Com", "branch": "V-TECH SOLUTIONS", "status": "Active", "duration": "3 Years", "description": "Bachelor of Commerce", "programType": "Undergraduate (UG)"}	2026-10-30 07:59:02.772	2026-10-30 07:59:02.772
e0a95c23-64c0-4afe-ba7e-03a62881c45f	courses	MBA	MBA	V-TECH SOLUTIONS	Active	{"code": "MBA", "name": "MBA", "branch": "V-TECH SOLUTIONS", "status": "Active", "duration": "2 Years", "description": "Master of Business Administration", "programType": "Postgraduate (PG)"}	2026-10-30 07:59:02.774	2026-10-30 07:59:02.774
c969d00b-2b0a-4221-82c3-47ef04d0ce3e	courses	MCA	MCA	V-TECH SOLUTIONS	Active	{"code": "MCA", "name": "MCA", "branch": "V-TECH SOLUTIONS", "status": "Active", "duration": "2 Years", "description": "Master of Computer Applications", "programType": "Postgraduate (PG)"}	2026-10-30 07:59:02.776	2026-10-30 07:59:02.776
2f874ded-1ec2-44f0-aab2-cc1ddc2f92de	courses	Computer Basics	VOC-01	V-TECH SOLUTIONS	Active	{"code": "VOC-01", "name": "Computer Basics", "branch": "V-TECH SOLUTIONS", "status": "Active", "duration": "3 Months", "description": "Fundamentals of computers and digital literacy", "programType": "Vocational Courses"}	2026-10-30 07:59:02.779	2026-10-30 07:59:02.779
bf606f06-c450-4faf-93ab-a7b10ee26f10	courses	Tally Essential Level 1	VOC-02	V-TECH SOLUTIONS	Active	{"code": "VOC-02", "name": "Tally Essential Level 1", "branch": "V-TECH SOLUTIONS", "status": "Active", "duration": "3 Months", "description": "Tally Prime basic accounting and bookkeeping", "programType": "Vocational Courses"}	2026-10-30 07:59:02.781	2026-10-30 07:59:02.781
10783514-d0d9-4cd4-9c6f-2d5ba67b34b0	courses	Tally Essential Level 2	VOC-03	V-TECH SOLUTIONS	Active	{"code": "VOC-03", "name": "Tally Essential Level 2", "branch": "V-TECH SOLUTIONS", "status": "Active", "duration": "3 Months", "description": "Tally Prime intermediate inventory and accounting", "programType": "Vocational Courses"}	2026-10-30 07:59:02.783	2026-10-30 07:59:02.783
66bc144e-b9e1-470b-97cc-9523867b247a	courses	Tally Essential Level 3	VOC-04	V-TECH SOLUTIONS	Active	{"code": "VOC-04", "name": "Tally Essential Level 3", "branch": "V-TECH SOLUTIONS", "status": "Active", "duration": "3 Months", "description": "Advanced corporate financial management in Tally", "programType": "Vocational Courses"}	2026-10-30 07:59:02.784	2026-10-30 07:59:02.784
439af778-f1a5-45b4-825a-10b4c60f793e	courses	Tally Comprehensive	VOC-05	V-TECH SOLUTIONS	Active	{"code": "VOC-05", "name": "Tally Comprehensive", "branch": "V-TECH SOLUTIONS", "status": "Active", "duration": "6 Months", "description": "End-to-end accounting, taxation and payroll in Tally", "programType": "Vocational Courses"}	2026-10-30 07:59:02.785	2026-10-30 07:59:02.785
31dc16de-648a-4ef6-a0cc-ebea05348f8c	courses	Tally Comprehensive with GST Simulation	VOC-06	V-TECH SOLUTIONS	Active	{"code": "VOC-06", "name": "Tally Comprehensive with GST Simulation", "branch": "V-TECH SOLUTIONS", "status": "Active", "duration": "6 Months", "description": "Comprehensive Tally with real-world GST simulation portal", "programType": "Vocational Courses"}	2026-10-30 07:59:02.786	2026-10-30 07:59:02.786
9fbdaaee-7a8b-4679-b18e-af655e6d2c3c	courses	Tally Essential Level 3 with GST Simulation	VOC-07	V-TECH SOLUTIONS	Active	{"code": "VOC-07", "name": "Tally Essential Level 3 with GST Simulation", "branch": "V-TECH SOLUTIONS", "status": "Active", "duration": "3 Months", "description": "Advanced Tally Level 3 with hands-on GST return simulation", "programType": "Vocational Courses"}	2026-10-30 07:59:02.787	2026-10-30 07:59:02.787
c5db30cd-03da-413f-a918-36feb725ebfe	courses	GST Using Tally Prime	VOC-08	V-TECH SOLUTIONS	Active	{"code": "VOC-08", "name": "GST Using Tally Prime", "branch": "V-TECH SOLUTIONS", "status": "Active", "duration": "3 Months", "description": "Goods & Services Tax compliance using Tally Prime", "programType": "Vocational Courses"}	2026-10-30 07:59:02.788	2026-10-30 07:59:02.788
7984af11-2a35-4fcc-9517-66a2ef4370eb	courses	GST Simulation	VOC-09	V-TECH SOLUTIONS	Active	{"code": "VOC-09", "name": "GST Simulation", "branch": "V-TECH SOLUTIONS", "status": "Active", "duration": "3 Months", "description": "Hands-on practical simulation of GST filings & returns", "programType": "Vocational Courses"}	2026-10-30 07:59:02.789	2026-10-30 07:59:02.789
1e5859dc-8e74-42f2-9607-93335e485f31	courses	GST Using Tally Prime with GST Simulation	VOC-10	V-TECH SOLUTIONS	Active	{"code": "VOC-10", "name": "GST Using Tally Prime with GST Simulation", "branch": "V-TECH SOLUTIONS", "status": "Active", "duration": "3 Months", "description": "Integrated Tally Prime and live GST simulation workshop", "programType": "Vocational Courses"}	2026-10-30 07:59:02.79	2026-10-30 07:59:02.79
e930d423-2474-476f-ad84-00f4ae3c89e4	courses	C Programming	VOC-11	V-TECH SOLUTIONS	Active	{"code": "VOC-11", "name": "C Programming", "branch": "V-TECH SOLUTIONS", "status": "Active", "duration": "3 Months", "description": "Structured programming fundamentals in C", "programType": "Vocational Courses"}	2026-10-30 07:59:02.791	2026-10-30 07:59:02.791
87b8391a-7a59-4ce9-a309-3f536b4224a3	courses	C++	VOC-12	V-TECH SOLUTIONS	Active	{"code": "VOC-12", "name": "C++", "branch": "V-TECH SOLUTIONS", "status": "Active", "duration": "3 Months", "description": "Object-Oriented Programming and algorithms in C++", "programType": "Vocational Courses"}	2026-10-30 07:59:02.793	2026-10-30 07:59:02.793
31282352-1aec-4933-97c0-20bbf0dfd178	courses	Data Structure Using C	VOC-13	V-TECH SOLUTIONS	Active	{"code": "VOC-13", "name": "Data Structure Using C", "branch": "V-TECH SOLUTIONS", "status": "Active", "duration": "3 Months", "description": "Arrays, Stacks, Queues, Trees, and Graphs in C", "programType": "Vocational Courses"}	2026-10-30 07:59:02.794	2026-10-30 07:59:02.794
bd3da6b6-4701-4093-8888-fe19e617d8f6	courses	Core Java	VOC-14	V-TECH SOLUTIONS	Active	{"code": "VOC-14", "name": "Core Java", "branch": "V-TECH SOLUTIONS", "status": "Active", "duration": "3 Months", "description": "Java OOPs, Collections, Multithreading, and Exception Handling", "programType": "Vocational Courses"}	2026-10-30 07:59:02.795	2026-10-30 07:59:02.795
b420314c-e8bb-4c3f-96ae-9e1fb2e33527	courses	Advanced Java	VOC-15	V-TECH SOLUTIONS	Active	{"code": "VOC-15", "name": "Advanced Java", "branch": "V-TECH SOLUTIONS", "status": "Active", "duration": "3 Months", "description": "J2EE, Servlets, JSP, JDBC, and Spring basics", "programType": "Vocational Courses"}	2026-10-30 07:59:02.796	2026-10-30 07:59:02.796
bafea513-0c8a-45e0-a035-3509144a5fa2	courses	Web Designing and Specialization	VOC-16	V-TECH SOLUTIONS	Active	{"code": "VOC-16", "name": "Web Designing and Specialization", "branch": "V-TECH SOLUTIONS", "status": "Active", "duration": "3 Months", "description": "HTML5, CSS3, JavaScript, Responsive UI, and Tailwind", "programType": "Vocational Courses"}	2026-10-30 07:59:02.797	2026-10-30 07:59:02.797
2948f0f7-b335-4602-a544-5317391fe79c	courses	Python	VOC-17	V-TECH SOLUTIONS	Active	{"code": "VOC-17", "name": "Python", "branch": "V-TECH SOLUTIONS", "status": "Active", "duration": "3 Months", "description": "Python core programming, data structures, and automation", "programType": "Vocational Courses"}	2026-10-30 07:59:02.799	2026-10-30 07:59:02.799
81c484c5-2355-456f-ada1-1ad1981f66f1	courses	Nudi, English Typing	VOC-18	V-TECH SOLUTIONS	Active	{"code": "VOC-18", "name": "Nudi, English Typing", "branch": "V-TECH SOLUTIONS", "status": "Active", "duration": "3 Months", "description": "Kannada Nudi & English touch typing professional speed course", "programType": "Vocational Courses"}	2026-10-30 07:59:02.8	2026-10-30 07:59:02.8
7f4459e8-dc98-403a-8df4-f69c59fac9fe	courses	Advanced Excel	VOC-19	V-TECH SOLUTIONS	Active	{"code": "VOC-19", "name": "Advanced Excel", "branch": "V-TECH SOLUTIONS", "status": "Active", "duration": "3 Months", "description": "VLOOKUP, XLOOKUP, Pivot Tables, Macros, and Dashboards", "programType": "Vocational Courses"}	2026-10-30 07:59:02.803	2026-10-30 07:59:02.803
a115e9e4-0915-41ee-9830-5c848fdb250a	courses	Spoken English	VOC-20	V-TECH SOLUTIONS	Active	{"code": "VOC-20", "name": "Spoken English", "branch": "V-TECH SOLUTIONS", "status": "Active", "duration": "3 Months", "description": "Corporate communication, grammar, fluency, and presentation skills", "programType": "Vocational Courses"}	2026-10-30 07:59:02.804	2026-10-30 07:59:02.804
8bef7345-9c1c-44c4-b8e0-6ba3fdd92660	courses	DBMS and SQL	VOC-21	V-TECH SOLUTIONS	Active	{"code": "VOC-21", "name": "DBMS and SQL", "branch": "V-TECH SOLUTIONS", "status": "Active", "duration": "3 Months", "description": "Relational databases, SQL queries, normalization, and optimization", "programType": "Vocational Courses"}	2026-10-30 07:59:02.805	2026-10-30 07:59:02.805
69a1d90b-6576-4da4-a58f-aa5066bb40ac	courses	AutoCAD (Civil, Mechanical, Electrical)	VOC-22	V-TECH SOLUTIONS	Active	{"code": "VOC-22", "name": "AutoCAD (Civil, Mechanical, Electrical)", "branch": "V-TECH SOLUTIONS", "status": "Active", "duration": "6 Months", "description": "2D drafting & 3D modeling across engineering disciplines", "programType": "Vocational Courses"}	2026-10-30 07:59:02.807	2026-10-30 07:59:02.807
eeed05ba-dc7f-4d92-8a19-6e1e804c56e3	courses	SolidWorks, Creo Catia, NX-CAD	VOC-23	V-TECH SOLUTIONS	Active	{"code": "VOC-23", "name": "SolidWorks, Creo Catia, NX-CAD", "branch": "V-TECH SOLUTIONS", "status": "Active", "duration": "6 Months", "description": "Advanced parametric mechanical CAD and product design", "programType": "Vocational Courses"}	2026-10-30 07:59:02.809	2026-10-30 07:59:02.809
96255b3e-088f-42cc-99ee-b3b66253efe5	courses	Revit	VOC-24	V-TECH SOLUTIONS	Active	{"code": "VOC-24", "name": "Revit", "branch": "V-TECH SOLUTIONS", "status": "Active", "duration": "6 Months", "description": "Building Information Modeling (BIM) architectural design", "programType": "Vocational Courses"}	2026-10-30 07:59:02.81	2026-10-30 07:59:02.81
fa455787-72ee-4a1b-8fab-16fa49d39e3f	courses	3DS Max	VOC-25	V-TECH SOLUTIONS	Active	{"code": "VOC-25", "name": "3DS Max", "branch": "V-TECH SOLUTIONS", "status": "Active", "duration": "6 Months", "description": "3D architectural visualization, texturing, and rendering", "programType": "Vocational Courses"}	2026-10-30 07:59:02.811	2026-10-30 07:59:02.811
edb9d197-8d7c-4d30-94a8-b55c9912ab45	courses	Java Full Stack	VOC-26	V-TECH SOLUTIONS	Active	{"code": "VOC-26", "name": "Java Full Stack", "branch": "V-TECH SOLUTIONS", "status": "Active", "duration": "6 Months", "description": "Full stack web development: Java, Spring Boot, React, and SQL", "programType": "Vocational Courses"}	2026-10-30 07:59:02.812	2026-10-30 07:59:02.812
d8a61b6d-c1ac-49a1-bb3d-72b750ce1eb2	courses	Data Analytics	VOC-27	V-TECH SOLUTIONS	Active	{"code": "VOC-27", "name": "Data Analytics", "branch": "V-TECH SOLUTIONS", "status": "Active", "duration": "6 Months", "description": "Data analytics with Python, Pandas, PowerBI, and SQL", "programType": "Vocational Courses"}	2026-10-30 07:59:02.813	2026-10-30 07:59:02.813
ed4ac310-389f-4513-8b87-d091cf8e3494	courses	Python Full Stack	VOC-28	V-TECH SOLUTIONS	Active	{"code": "VOC-28", "name": "Python Full Stack", "branch": "V-TECH SOLUTIONS", "status": "Active", "duration": "6 Months", "description": "Full stack development with Python, Django, FastAPI, and React", "programType": "Vocational Courses"}	2026-10-30 07:59:02.814	2026-10-30 07:59:02.814
246fbe51-d548-4e59-8e9f-19f3ea17746f	specializations	Finance	BBA-FIN	V-TECH SOLUTIONS	Active	{"code": "BBA-FIN", "name": "Finance", "branch": "V-TECH SOLUTIONS", "course": "BBA", "status": "Active"}	2026-10-30 07:59:02.815	2026-10-30 07:59:02.815
3cf629d1-5052-41a3-8df4-86c65ac626d9	specializations	Marketing	BBA-MKT	V-TECH SOLUTIONS	Active	{"code": "BBA-MKT", "name": "Marketing", "branch": "V-TECH SOLUTIONS", "course": "BBA", "status": "Active"}	2026-10-30 07:59:02.816	2026-10-30 07:59:02.816
f4b439db-759c-4d60-9128-f86e54570800	specializations	Human Resource Management	BBA-HRM	V-TECH SOLUTIONS	Active	{"code": "BBA-HRM", "name": "Human Resource Management", "branch": "V-TECH SOLUTIONS", "course": "BBA", "status": "Active"}	2026-10-30 07:59:02.818	2026-10-30 07:59:02.818
dfd1e3ac-1c43-482f-91e6-d4679a9eaac8	specializations	Digital Marketing	BBA-DM	V-TECH SOLUTIONS	Active	{"code": "BBA-DM", "name": "Digital Marketing", "branch": "V-TECH SOLUTIONS", "course": "BBA", "status": "Active"}	2026-10-30 07:59:02.819	2026-10-30 07:59:02.819
a5c824f1-47f4-4003-a45c-dae7af0f4277	specializations	Data Science and Artificial Intelligence	BBA-DSAI	V-TECH SOLUTIONS	Active	{"code": "BBA-DSAI", "name": "Data Science and Artificial Intelligence", "branch": "V-TECH SOLUTIONS", "course": "BBA", "status": "Active"}	2026-10-30 07:59:02.821	2026-10-30 07:59:02.821
f7b34ea4-a701-4e5a-b1a0-53f9dcec10b4	specializations	Computer Science and Information Technology	BCA-CSIT	V-TECH SOLUTIONS	Active	{"code": "BCA-CSIT", "name": "Computer Science and Information Technology", "branch": "V-TECH SOLUTIONS", "course": "BCA", "status": "Active"}	2026-10-30 07:59:02.823	2026-10-30 07:59:02.823
2f651fd8-51c7-44ab-b803-dd299269f758	specializations	Data Science and Artificial Intelligence	BCA-DSAI	V-TECH SOLUTIONS	Active	{"code": "BCA-DSAI", "name": "Data Science and Artificial Intelligence", "branch": "V-TECH SOLUTIONS", "course": "BCA", "status": "Active"}	2026-10-30 07:59:02.824	2026-10-30 07:59:02.824
b1f5ae64-5b97-4af0-b07d-8d13f17631bf	specializations	Cloud and DevOps	BCA-CLD	V-TECH SOLUTIONS	Active	{"code": "BCA-CLD", "name": "Cloud and DevOps", "branch": "V-TECH SOLUTIONS", "course": "BCA", "status": "Active"}	2026-10-30 07:59:02.825	2026-10-30 07:59:02.825
2f796387-0bdc-4944-b0fe-f9b0bf26b5fe	specializations	Cyber Security and Artificial Intelligence	BCA-CSAI	V-TECH SOLUTIONS	Active	{"code": "BCA-CSAI", "name": "Cyber Security and Artificial Intelligence", "branch": "V-TECH SOLUTIONS", "course": "BCA", "status": "Active"}	2026-10-30 07:59:02.826	2026-10-30 07:59:02.826
73e54766-da88-4e81-8951-41782bb87863	specializations	Artificial Intelligence and Machine Learning	BCA-AIML	V-TECH SOLUTIONS	Active	{"code": "BCA-AIML", "name": "Artificial Intelligence and Machine Learning", "branch": "V-TECH SOLUTIONS", "course": "BCA", "status": "Active"}	2026-10-30 07:59:02.827	2026-10-30 07:59:02.827
5bea70a5-edd7-4c80-8dd2-ad32ace48a48	specializations	AI for International Finance	BCOM-AIIF	V-TECH SOLUTIONS	Active	{"code": "BCOM-AIIF", "name": "AI for International Finance", "branch": "V-TECH SOLUTIONS", "course": "B.Com", "status": "Active"}	2026-10-30 07:59:02.829	2026-10-30 07:59:02.829
082c2173-a0b0-430d-a174-931f4014a7ff	specializations	Accounting and Finance	BCOM-AF	V-TECH SOLUTIONS	Active	{"code": "BCOM-AF", "name": "Accounting and Finance", "branch": "V-TECH SOLUTIONS", "course": "B.Com", "status": "Active"}	2026-10-30 07:59:02.83	2026-10-30 07:59:02.83
956004d0-3b81-4b73-81f3-6d486a6fb36c	specializations	International Finance and Accounting (Accredited by ACCA, UK)	BCOM-IFA	V-TECH SOLUTIONS	Active	{"code": "BCOM-IFA", "name": "International Finance and Accounting (Accredited by ACCA, UK)", "branch": "V-TECH SOLUTIONS", "course": "B.Com", "status": "Active"}	2026-10-30 07:59:02.83	2026-10-30 07:59:02.83
609e0e06-b4c6-4e02-a320-8c0abe8aa80e	specializations	Human Resource Management	MBA-HRM	V-TECH SOLUTIONS	Active	{"code": "MBA-HRM", "name": "Human Resource Management", "branch": "V-TECH SOLUTIONS", "course": "MBA", "status": "Active"}	2026-10-30 07:59:02.831	2026-10-30 07:59:02.831
554480d9-dcad-4198-a00a-240129082c58	specializations	Finance	MBA-FIN	V-TECH SOLUTIONS	Active	{"code": "MBA-FIN", "name": "Finance", "branch": "V-TECH SOLUTIONS", "course": "MBA", "status": "Active"}	2026-10-30 07:59:02.832	2026-10-30 07:59:02.832
74e6633c-bdb0-4e25-8ff2-3cbd408160ad	specializations	Marketing	MBA-MKT	V-TECH SOLUTIONS	Active	{"code": "MBA-MKT", "name": "Marketing", "branch": "V-TECH SOLUTIONS", "course": "MBA", "status": "Active"}	2026-10-30 07:59:02.834	2026-10-30 07:59:02.834
5a191d6c-f99f-48de-97b8-16f31159b184	specializations	General Management	MBA-GM	V-TECH SOLUTIONS	Active	{"code": "MBA-GM", "name": "General Management", "branch": "V-TECH SOLUTIONS", "course": "MBA", "status": "Active"}	2026-10-30 07:59:02.836	2026-10-30 07:59:02.836
4abbc958-35df-495f-b19f-7d523b8af216	specializations	Finance and Marketing	MBA-FM	V-TECH SOLUTIONS	Active	{"code": "MBA-FM", "name": "Finance and Marketing", "branch": "V-TECH SOLUTIONS", "course": "MBA", "status": "Active"}	2026-10-30 07:59:02.838	2026-10-30 07:59:02.838
88f52bd9-ecfa-4ce4-88e0-39ce26840566	specializations	Human Resource Management and Finance	MBA-HRMF	V-TECH SOLUTIONS	Active	{"code": "MBA-HRMF", "name": "Human Resource Management and Finance", "branch": "V-TECH SOLUTIONS", "course": "MBA", "status": "Active"}	2026-10-30 07:59:02.839	2026-10-30 07:59:02.839
80ccc2a4-254c-417e-a79a-3e9c5159942f	specializations	Marketing and Human Resource Management	MBA-MHRM	V-TECH SOLUTIONS	Active	{"code": "MBA-MHRM", "name": "Marketing and Human Resource Management", "branch": "V-TECH SOLUTIONS", "course": "MBA", "status": "Active"}	2026-10-30 07:59:02.84	2026-10-30 07:59:02.84
ca84577a-7c73-4dc6-b52e-ce14c52f5e48	specializations	Marketing and Business Analytics	MBA-MBA	V-TECH SOLUTIONS	Active	{"code": "MBA-MBA", "name": "Marketing and Business Analytics", "branch": "V-TECH SOLUTIONS", "course": "MBA", "status": "Active"}	2026-10-30 07:59:02.842	2026-10-30 07:59:02.842
0804b8ac-e574-4dd2-8a78-42c0eb158a25	batches	2026 - 2029	BATCH-20262029	V-TECH SOLUTIONS	Active	{"code": "BATCH-20262029", "name": "2026 - 2029", "branch": "V-TECH SOLUTIONS", "course": "B.Com", "status": "Active"}	2026-11-08 19:11:18.085	2026-11-08 19:11:18.085
79097031-b165-4bbb-b017-09e892f4557c	specializations	Finance and Business Analytics	MBA-FBA	V-TECH SOLUTIONS	Active	{"code": "MBA-FBA", "name": "Finance and Business Analytics", "branch": "V-TECH SOLUTIONS", "course": "MBA", "status": "Active"}	2026-10-30 07:59:02.843	2026-10-30 07:59:02.843
8091f61b-09ad-49a5-96a8-3ae0c47b06c8	specializations	Human Resource and Business Analytics	MBA-HRBA	V-TECH SOLUTIONS	Active	{"code": "MBA-HRBA", "name": "Human Resource and Business Analytics", "branch": "V-TECH SOLUTIONS", "course": "MBA", "status": "Active"}	2026-10-30 07:59:02.844	2026-10-30 07:59:02.844
6c61883c-3750-41d4-93dc-8ac7a5f2eb54	specializations	Supply Chain, Production and Operations Management	MBA-SCPOM	V-TECH SOLUTIONS	Active	{"code": "MBA-SCPOM", "name": "Supply Chain, Production and Operations Management", "branch": "V-TECH SOLUTIONS", "course": "MBA", "status": "Active"}	2026-10-30 07:59:02.845	2026-10-30 07:59:02.845
48f17f96-4fd5-4766-b454-862a8eb905ab	specializations	Business Intelligence and Analytics	MBA-BIA	V-TECH SOLUTIONS	Active	{"code": "MBA-BIA", "name": "Business Intelligence and Analytics", "branch": "V-TECH SOLUTIONS", "course": "MBA", "status": "Active"}	2026-10-30 07:59:02.846	2026-10-30 07:59:02.846
83454b10-690f-4677-91fc-7507ea0b4ae4	specializations	AI for International Finance	MBA-AIIF	V-TECH SOLUTIONS	Active	{"code": "MBA-AIIF", "name": "AI for International Finance", "branch": "V-TECH SOLUTIONS", "course": "MBA", "status": "Active"}	2026-10-30 07:59:02.846	2026-10-30 07:59:02.846
8013cc67-d279-440e-a87b-31c17ec55822	specializations	International Finance (Accredited by ACCA, UK)	MBA-IF	V-TECH SOLUTIONS	Active	{"code": "MBA-IF", "name": "International Finance (Accredited by ACCA, UK)", "branch": "V-TECH SOLUTIONS", "course": "MBA", "status": "Active"}	2026-10-30 07:59:02.847	2026-10-30 07:59:02.847
41ffbbb0-fc44-4b4d-a603-048a0372edde	specializations	Data Science and Artificial Intelligence	MBA-DSAI	V-TECH SOLUTIONS	Active	{"code": "MBA-DSAI", "name": "Data Science and Artificial Intelligence", "branch": "V-TECH SOLUTIONS", "course": "MBA", "status": "Active"}	2026-10-30 07:59:02.848	2026-10-30 07:59:02.848
007d3cdd-6997-43ba-bb0a-ae61628718a9	specializations	Digital Marketing and e-Commerce	MBA-DMEC	V-TECH SOLUTIONS	Active	{"code": "MBA-DMEC", "name": "Digital Marketing and e-Commerce", "branch": "V-TECH SOLUTIONS", "course": "MBA", "status": "Active"}	2026-10-30 07:59:02.849	2026-10-30 07:59:02.849
f6f603ca-f308-4201-89b3-2d9eb7ac9470	specializations	AI for Finance	MBA-AIF	V-TECH SOLUTIONS	Active	{"code": "MBA-AIF", "name": "AI for Finance", "branch": "V-TECH SOLUTIONS", "course": "MBA", "status": "Active"}	2026-10-30 07:59:02.85	2026-10-30 07:59:02.85
bb9ede01-32c7-47fc-bd92-00d8dc0907f0	specializations	AI for Marketing	MBA-AIM	V-TECH SOLUTIONS	Active	{"code": "MBA-AIM", "name": "AI for Marketing", "branch": "V-TECH SOLUTIONS", "course": "MBA", "status": "Active"}	2026-10-30 07:59:02.852	2026-10-30 07:59:02.852
1785c026-959e-42b7-b15d-80e7e2d991a2	specializations	AI for Human Resources	MBA-AIHR	V-TECH SOLUTIONS	Active	{"code": "MBA-AIHR", "name": "AI for Human Resources", "branch": "V-TECH SOLUTIONS", "course": "MBA", "status": "Active"}	2026-10-30 07:59:02.853	2026-10-30 07:59:02.853
1b2d03ad-5112-484f-ae00-c00e8b8f9798	specializations	Computer Science and Information Technology	MCA-CSIT	V-TECH SOLUTIONS	Active	{"code": "MCA-CSIT", "name": "Computer Science and Information Technology", "branch": "V-TECH SOLUTIONS", "course": "MCA", "status": "Active"}	2026-10-30 07:59:02.853	2026-10-30 07:59:02.853
3bc6e7ca-746c-40b5-9b7f-622990ab432d	specializations	FinTech and Artificial Intelligence	MCA-FTAI	V-TECH SOLUTIONS	Active	{"code": "MCA-FTAI", "name": "FinTech and Artificial Intelligence", "branch": "V-TECH SOLUTIONS", "course": "MCA", "status": "Active"}	2026-10-30 07:59:02.854	2026-10-30 07:59:02.854
f41c0ec0-1327-4f1e-8979-c88f384a6a75	specializations	Cyber Security and Artificial Intelligence	MCA-CSAI	V-TECH SOLUTIONS	Active	{"code": "MCA-CSAI", "name": "Cyber Security and Artificial Intelligence", "branch": "V-TECH SOLUTIONS", "course": "MCA", "status": "Active"}	2026-10-30 07:59:02.855	2026-10-30 07:59:02.855
367d0c00-e69d-46a8-ac39-df2a7437114f	specializations	Data Science and Artificial Intelligence	MCA-DSAI	V-TECH SOLUTIONS	Active	{"code": "MCA-DSAI", "name": "Data Science and Artificial Intelligence", "branch": "V-TECH SOLUTIONS", "course": "MCA", "status": "Active"}	2026-10-30 07:59:02.856	2026-10-30 07:59:02.856
4fdb0d0b-0500-45cb-9870-8d0f169a5d36	specializations	Generative and Agentic AI	MCA-GAI	V-TECH SOLUTIONS	Active	{"code": "MCA-GAI", "name": "Generative and Agentic AI", "branch": "V-TECH SOLUTIONS", "course": "MCA", "status": "Active"}	2026-10-30 07:59:02.858	2026-10-30 07:59:02.858
77858337-9571-4ad4-a21b-30db1a623b0d	specializations	Cloud and DevOps	MCA-CLD	V-TECH SOLUTIONS	Active	{"code": "MCA-CLD", "name": "Cloud and DevOps", "branch": "V-TECH SOLUTIONS", "course": "MCA", "status": "Active"}	2026-10-30 07:59:02.859	2026-10-30 07:59:02.859
975fd386-e3b5-4943-aa3f-956de8d2d94c	specializations	Full Stack Development	MCA-FSD	V-TECH SOLUTIONS	Active	{"code": "MCA-FSD", "name": "Full Stack Development", "branch": "V-TECH SOLUTIONS", "course": "MCA", "status": "Active"}	2026-10-30 07:59:02.86	2026-10-30 07:59:02.86
54fd0ee9-913f-4032-82ed-3fb25da2afd2	specializations	Artificial Intelligence and Machine Learning	MCA-AIML	V-TECH SOLUTIONS	Active	{"code": "MCA-AIML", "name": "Artificial Intelligence and Machine Learning", "branch": "V-TECH SOLUTIONS", "course": "MCA", "status": "Active"}	2026-10-30 07:59:02.861	2026-10-30 07:59:02.861
8fcabcf1-ed59-4b7e-ab52-d300c2bdccf6	specializations	Accounting and Finance	MCOM-AF	V-TECH SOLUTIONS	Active	{"code": "MCOM-AF", "name": "Accounting and Finance", "branch": "V-TECH SOLUTIONS", "course": "M.Com", "status": "Active"}	2026-10-30 07:59:02.862	2026-10-30 07:59:02.862
50d8ff67-70f2-49c5-a696-6a28ef14571f	specializations	AI for International Finance	MCOM-AIIF	V-TECH SOLUTIONS	Active	{"code": "MCOM-AIIF", "name": "AI for International Finance", "branch": "V-TECH SOLUTIONS", "course": "M.Com", "status": "Active"}	2026-10-30 07:59:02.863	2026-10-30 07:59:02.863
ef90fa39-e81e-4491-b601-75246eeb8936	specializations	International Finance (Accredited by ACCA, UK)	MCOM-IF	V-TECH SOLUTIONS	Active	{"code": "MCOM-IF", "name": "International Finance (Accredited by ACCA, UK)", "branch": "V-TECH SOLUTIONS", "course": "M.Com", "status": "Active"}	2026-10-30 07:59:02.864	2026-10-30 07:59:02.864
4dc830ea-200d-4f33-b98a-559a168222f6	batches	2026 - 2029	BATCH-20262029	V-TECH SOLUTIONS	Active	{"code": "BATCH-20262029", "name": "2026 - 2029", "branch": "V-TECH SOLUTIONS", "course": "BCA", "status": "Active"}	2026-11-08 19:11:27.368	2026-11-08 19:11:27.368
ef10cb96-8ebd-4069-9785-2f56a2c03ae9	lead-sources	Walk-in	\N	V-TECH SOLUTIONS	Active	{"name": "Walk-in", "branch": "V-TECH SOLUTIONS", "status": "Active", "sourceType": "Direct", "description": "Student visits college directly"}	2026-12-15 07:06:07.137	2026-12-15 07:06:07.137
\.


--
-- Data for Name: notifications; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.notifications (id, organization_id, branch_id, user_id, title, message, notification_type, priority, channel, status, related_entity, entity_id, action_url, metadata, read_at, sent_at, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: organizations; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.organizations (id, organization_name, organization_code, email, phone, website, address, city, state, country, pincode, gst_number, logo, timezone, status, created_at, updated_at, deleted_at) FROM stdin;
5be7f91b-bed9-41e4-8fac-2c1cbf81d1b3	VIDYAVAHINI 	VG1	vidyavahini@gmail.com	9876543210	\N	\N	\N	\N	\N	\N	\N	https://tse4.mm.bing.net/th/id/OIP.wvGrirFl1uP-s2SfoG34QQHaHa?r=0&rs=1&pid=ImgDetMain&o=7&rm=3	\N	ACTIVE	2026-09-29 18:04:10.331	2026-09-29 18:04:10.331	\N
\.


--
-- Data for Name: permission_templates; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.permission_templates (id, name, description, color, status, total_modules, users_assigned, created_by, modules, created_at, updated_at, deleted_at) FROM stdin;
751889da-a924-42c4-a678-4225fc8b4664	Branch Admin	Full branch operations — all modules with complete access	#635BFF	ACTIVE	4	8	Super Admin	[{"module": "Dashboard", "subText": "Dashboard access and overview permissions", "permissions": {"view": true, "export": true}, "allowedActions": ["view", "export"]}, {"module": "Leads", "subText": "Lead management and assignment parameters", "permissions": {"edit": true, "view": true, "assign": true, "create": true, "delete": true, "export": true}, "allowedActions": ["view", "create", "edit", "delete", "assign", "export"]}, {"module": "Follow-ups", "subText": "Follow-up management and log tracking", "permissions": {"edit": true, "view": true, "create": true, "delete": true}, "allowedActions": ["view", "create", "edit", "delete"]}, {"module": "Counseling", "subText": "Counseling & sessions schedule controls", "permissions": {"edit": true, "view": true, "assign": true, "create": true}, "allowedActions": ["view", "create", "edit", "assign"]}]	2026-09-29 17:47:47.455	2026-09-29 17:47:47.455	\N
3dbca653-f00e-48a5-a75e-23eac93d142e	Telecaller	Manage leads, follow-ups and calls only	#0EA5E9	ACTIVE	3	15	Super Admin	[{"module": "Dashboard", "subText": "Dashboard access and overview permissions", "permissions": {"view": true, "export": false}, "allowedActions": ["view", "export"]}, {"module": "Leads", "subText": "Lead management and assignment parameters", "permissions": {"edit": true, "view": true, "assign": false, "create": true, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "assign", "export"]}, {"module": "Follow-ups", "subText": "Follow-up management and log tracking", "permissions": {"edit": true, "view": true, "create": true, "delete": false}, "allowedActions": ["view", "create", "edit", "delete"]}]	2026-09-29 17:47:47.465	2026-09-29 17:47:47.465	\N
a1e6b241-9b04-4f52-ad82-f87aa9da1e8a	Counselor	Counseling, meetings & lead conversion access	#10B981	ACTIVE	4	10	Super Admin	[{"module": "Dashboard", "subText": "Dashboard access and overview permissions", "permissions": {"view": true, "export": false}, "allowedActions": ["view", "export"]}, {"module": "Leads", "subText": "Lead management and assignment parameters", "permissions": {"edit": true, "view": true, "assign": true, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "assign", "export"]}, {"module": "Follow-ups", "subText": "Follow-up management and log tracking", "permissions": {"edit": true, "view": true, "create": true, "delete": false}, "allowedActions": ["view", "create", "edit", "delete"]}, {"module": "Counseling", "subText": "Counseling & sessions schedule controls", "permissions": {"edit": true, "view": true, "assign": false, "create": true}, "allowedActions": ["view", "create", "edit", "assign"]}]	2026-09-29 17:47:47.469	2026-09-29 17:47:47.469	\N
61d702e8-0300-466f-8f37-15378e8e27a0	accountant	manage the accounts	#635BFF	DELETED	4	0	Super Admin	[{"module": "Dashboard", "subText": "Dashboard access and overview permissions", "permissions": {"view": true, "export": true}, "allowedActions": ["view", "export"]}, {"module": "WhatsApp", "subText": "Official WhatsApp messaging, templates & contacts management", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "assign", "export"]}, {"module": "User Management", "subText": "Staff accounts, password resets & access rights control", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false, "approve": false}, "allowedActions": ["view", "create", "edit", "delete", "assign", "approve"]}, {"module": "Lead Management", "subText": "Lead capture, assignment, timeline tracking & bulk entry", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "assign", "export"]}, {"module": "Admissions", "subText": "Student application, approvals and enrollment portal", "permissions": {"edit": true, "view": true, "print": true, "create": true, "delete": true, "export": true, "approve": true}, "allowedActions": ["view", "create", "edit", "delete", "approve", "export", "print"]}, {"module": "Students", "subText": "Enrolled student directory, ID cards and history", "permissions": {"edit": false, "view": false, "print": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "export", "print"]}, {"module": "Finance", "subText": "Fee payments, ledger & transaction records", "permissions": {"edit": true, "view": true, "print": true, "create": true, "export": true, "approve": true}, "allowedActions": ["view", "create", "edit", "approve", "export", "print"]}, {"module": "Reports & Analytics", "subText": "Performance analytics, exports and PDF summary reports", "permissions": {"view": true, "print": true, "export": true}, "allowedActions": ["view", "export", "print"]}, {"module": "Masters", "subText": "Courses, batches, fee structures, lead sources & org setup", "permissions": {"edit": false, "view": false, "create": false, "delete": false, "export": false, "approve": false}, "allowedActions": ["view", "create", "edit", "delete", "approve", "export"]}, {"module": "Follow-ups", "subText": "Follow-up management and log tracking", "permissions": {"edit": false, "view": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete"]}, {"module": "Counseling", "subText": "Counseling & sessions schedule controls", "permissions": {"edit": false, "view": false, "assign": false, "create": false}, "allowedActions": ["view", "create", "edit", "assign"]}, {"module": "Documents", "subText": "Uploaded student certificates & files", "permissions": {"view": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "delete", "export"]}, {"module": "Communication", "subText": "SMS, Email & WhatsApp messaging logs", "permissions": {"view": false, "assign": false, "create": false, "export": false}, "allowedActions": ["view", "create", "assign", "export"]}, {"module": "Tasks & Calendar", "subText": "Staff schedule, reminders & task tracking", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete", "assign"]}, {"module": "Meetings", "subText": "Campus visits and demo schedules", "permissions": {"edit": false, "view": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete"]}, {"module": "Roles & Permissions", "subText": "Permission template matrix & access configuration", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false, "approve": false}, "allowedActions": ["view", "create", "edit", "delete", "assign", "approve"]}, {"module": "Branch Settings", "subText": "Branch profile & system configuration parameters", "permissions": {"edit": false, "view": false}, "allowedActions": ["view", "edit"]}]	2026-10-08 11:35:02.363	2026-11-10 07:37:08.26	2026-11-10 07:37:08.258
98a23986-4fc5-4483-bc21-a955cbcfb006	mmmm		#635BFF	DELETED	1	0	Super Admin	[{"module": "Dashboard", "subText": "Dashboard access and overview permissions", "permissions": {"view": false, "export": false}, "allowedActions": ["view", "export"]}, {"module": "WhatsApp", "subText": "Official WhatsApp messaging, templates & contacts management", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "assign", "export"]}, {"module": "User Management", "subText": "Staff accounts, password resets & access rights control", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false, "approve": false}, "allowedActions": ["view", "create", "edit", "delete", "assign", "approve"]}, {"module": "Lead Management", "subText": "Lead capture, assignment, timeline tracking & bulk entry", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "assign", "export"]}, {"module": "Admissions", "subText": "Student application, approvals and enrollment portal", "permissions": {"edit": false, "view": false, "print": false, "create": false, "delete": false, "export": false, "approve": false}, "allowedActions": ["view", "create", "edit", "delete", "approve", "export", "print"]}, {"module": "Students", "subText": "Enrolled student directory, ID cards and history", "permissions": {"edit": false, "view": false, "print": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "export", "print"]}, {"module": "Finance", "subText": "Fee payments, ledger & transaction records", "permissions": {"edit": false, "view": false, "print": false, "create": false, "export": false, "approve": false}, "allowedActions": ["view", "create", "edit", "approve", "export", "print"]}, {"module": "Reports & Analytics", "subText": "Performance analytics, exports and PDF summary reports", "permissions": {"view": false, "print": false, "export": false}, "allowedActions": ["view", "export", "print"]}, {"module": "Masters", "subText": "Courses, batches, fee structures, lead sources & org setup", "permissions": {"edit": false, "view": false, "create": false, "delete": false, "export": false, "approve": false}, "allowedActions": ["view", "create", "edit", "delete", "approve", "export"]}, {"module": "Follow-ups", "subText": "Follow-up management and log tracking", "permissions": {"edit": false, "view": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete"]}, {"module": "Counseling", "subText": "Counseling & sessions schedule controls", "permissions": {"edit": false, "view": false, "assign": false, "create": false}, "allowedActions": ["view", "create", "edit", "assign"]}, {"module": "Documents", "subText": "Uploaded student certificates & files", "permissions": {"view": true, "create": true, "delete": true, "export": true}, "allowedActions": ["view", "create", "delete", "export"]}, {"module": "Tasks & Calendar", "subText": "Staff schedule, reminders & task tracking", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete", "assign"]}, {"module": "Meetings", "subText": "Campus visits and demo schedules", "permissions": {"edit": false, "view": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete"]}, {"module": "Roles & Permissions", "subText": "Permission template matrix & access configuration", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false, "approve": false}, "allowedActions": ["view", "create", "edit", "delete", "assign", "approve"]}, {"module": "Branch Settings", "subText": "Branch profile & system configuration parameters", "permissions": {"edit": false, "view": false}, "allowedActions": ["view", "edit"]}, {"module": "Communication", "subText": "SMS, Email & WhatsApp messaging logs", "permissions": {"view": false, "assign": false, "create": false, "export": false}, "allowedActions": ["view", "create", "assign", "export"]}]	2026-11-10 05:33:48.48	2026-11-10 07:39:06.557	2026-11-10 07:39:06.555
4b0c70ff-9268-4e2b-b75c-567964895fd4	M		#635BFF	DELETED	1	0	Super Admin	[{"module": "Dashboard", "subText": "Dashboard access and overview permissions", "permissions": {"view": true, "export": false}, "allowedActions": ["view", "export"]}, {"module": "WhatsApp", "subText": "Official WhatsApp messaging, templates & contacts management", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "assign", "export"]}, {"module": "User Management", "subText": "Staff accounts, password resets & access rights control", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false, "approve": false}, "allowedActions": ["view", "create", "edit", "delete", "assign", "approve"]}, {"module": "Lead Management", "subText": "Lead capture, assignment, timeline tracking & bulk entry", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "assign", "export"]}, {"module": "Admissions", "subText": "Student application, approvals and enrollment portal", "permissions": {"edit": false, "view": false, "print": false, "create": false, "delete": false, "export": false, "approve": false}, "allowedActions": ["view", "create", "edit", "delete", "approve", "export", "print"]}, {"module": "Students", "subText": "Enrolled student directory, ID cards and history", "permissions": {"edit": false, "view": false, "print": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "export", "print"]}, {"module": "Finance", "subText": "Fee payments, ledger & transaction records", "permissions": {"edit": false, "view": false, "print": false, "create": false, "export": false, "approve": false}, "allowedActions": ["view", "create", "edit", "approve", "export", "print"]}, {"module": "Reports & Analytics", "subText": "Performance analytics, exports and PDF summary reports", "permissions": {"view": false, "print": false, "export": false}, "allowedActions": ["view", "export", "print"]}, {"module": "Masters", "subText": "Courses, batches, fee structures, lead sources & org setup", "permissions": {"edit": false, "view": false, "create": false, "delete": false, "export": false, "approve": false}, "allowedActions": ["view", "create", "edit", "delete", "approve", "export"]}, {"module": "Follow-ups", "subText": "Follow-up management and log tracking", "permissions": {"edit": false, "view": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete"]}, {"module": "Counseling", "subText": "Counseling & sessions schedule controls", "permissions": {"edit": false, "view": false, "assign": false, "create": false}, "allowedActions": ["view", "create", "edit", "assign"]}, {"module": "Documents", "subText": "Uploaded student certificates & files", "permissions": {"view": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "delete", "export"]}, {"module": "Tasks & Calendar", "subText": "Staff schedule, reminders & task tracking", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete", "assign"]}, {"module": "Meetings", "subText": "Campus visits and demo schedules", "permissions": {"edit": false, "view": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete"]}, {"module": "Roles & Permissions", "subText": "Permission template matrix & access configuration", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false, "approve": false}, "allowedActions": ["view", "create", "edit", "delete", "assign", "approve"]}, {"module": "Branch Settings", "subText": "Branch profile & system configuration parameters", "permissions": {"edit": false, "view": false}, "allowedActions": ["view", "edit"]}, {"module": "Communication", "subText": "SMS, Email & WhatsApp messaging logs", "permissions": {"view": false, "assign": false, "create": false, "export": false}, "allowedActions": ["view", "create", "assign", "export"]}]	2026-11-07 11:34:49.27	2026-11-10 05:41:09.647	2026-11-10 05:41:09.645
ce4e82d8-a593-4065-8ca9-6719ab464aed	lll		#635BFF	DELETED	1	0	Super Admin	[{"module": "Admissions", "subText": "Student application, approvals and enrollment portal", "permissions": {"edit": false, "view": false, "print": false, "create": false, "delete": false, "export": false, "approve": false}, "allowedActions": ["view", "create", "edit", "delete", "approve", "export", "print"], "actionPermissions": {"admissions.edit": false, "admissions.view": false, "admissions.cancel": false, "admissions.create": false, "admissions.delete": false, "admissions.export": false, "admissions.approve": false, "admissions.print_form": false, "admissions.generate_number": false}}, {"module": "Branch Settings", "subText": "Branch profile & system configuration parameters", "permissions": {"edit": false, "view": false}, "allowedActions": ["view", "edit"], "actionPermissions": {"settings.edit": false, "settings.view": false}}, {"module": "Branches", "subText": "Organization campus branches directory and setup", "permissions": {"edit": false, "view": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "export"], "actionPermissions": {"branches.edit": false, "branches.view": false, "branches.create": false, "branches.delete": false, "branches.export": false}}, {"module": "Communication", "subText": "SMS, Email & WhatsApp messaging logs", "permissions": {"view": false, "assign": false, "create": false, "export": false}, "allowedActions": ["view", "create", "assign", "export"], "actionPermissions": {"communication.view": false, "communication.assign": false, "communication.create": false, "communication.export": false}}, {"module": "Counseling", "subText": "Counseling & sessions schedule controls", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false, "approve": false}, "allowedActions": ["view", "create", "edit", "delete", "assign", "approve"], "actionPermissions": {"counseling.edit": false, "counseling.view": false, "counseling.assign": false, "counseling.create": false, "counseling.delete": false, "counseling.approve": false}}, {"module": "Dashboard", "subText": "Dashboard access and overview permissions", "permissions": {"view": false, "export": false}, "allowedActions": ["view", "export"], "actionPermissions": {"dashboard.view": false, "dashboard.export": false}}, {"module": "Documents", "subText": "Uploaded student certificates & files", "permissions": {"edit": false, "view": false, "create": false, "delete": false, "export": false, "approve": false}, "allowedActions": ["view", "create", "edit", "delete", "approve", "export"], "actionPermissions": {"documents.edit": false, "documents.view": false, "documents.create": false, "documents.delete": false, "documents.export": false, "documents.reject": false, "documents.verify": false, "documents.download": false}}, {"module": "Finance", "subText": "Fee payments, ledger & transaction records", "permissions": {"edit": false, "view": false, "print": false, "create": false, "delete": false, "export": false, "approve": false}, "allowedActions": ["view", "create", "edit", "delete", "approve", "export", "print"], "actionPermissions": {"finance.view": false, "finance.delete": false, "finance.refund": false, "finance.collect_fee": false, "finance.edit_payment": false, "finance.print_receipt": false, "finance.export_reports": false}}, {"module": "Follow-ups", "subText": "Follow-up management and log tracking", "permissions": {"edit": false, "view": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete"], "actionPermissions": {"followups.edit": false, "followups.view": false, "followups.create": false, "followups.delete": false}}, {"module": "Integrations", "subText": "API keys, webhooks and lead source integrations", "permissions": {"edit": false, "view": false}, "allowedActions": ["view", "edit"], "actionPermissions": {"integrations.view": false, "integrations.manage": false}}, {"module": "Lead Management", "subText": "Lead capture, assignment, timeline tracking & bulk entry", "permissions": {"edit": true, "view": true, "assign": true, "create": true, "delete": true, "export": true}, "allowedActions": ["view", "create", "edit", "delete", "assign", "export"], "actionPermissions": {"leads.edit": true, "leads.view": true, "leads.assign": true, "leads.create": true, "leads.delete": true, "leads.export": true, "leads.import": true, "leads.bulk_add": true, "leads.transfer": true, "leads.add_single": true, "leads.view_timeline": true, "leads.merge_duplicates": true}}, {"module": "Masters", "subText": "Courses, batches, fee structures, lead sources & org setup", "permissions": {"edit": false, "view": false, "create": false, "delete": false, "export": false, "approve": false}, "allowedActions": ["view", "create", "edit", "delete", "approve", "export"], "actionPermissions": {"masters.edit": false, "masters.view": false, "masters.create": false, "masters.delete": false, "masters.activate": false, "masters.deactivate": false}}, {"module": "Meetings", "subText": "Campus visits and demo schedules", "permissions": {"edit": false, "view": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete"], "actionPermissions": {"meetings.edit": false, "meetings.view": false, "meetings.create": false, "meetings.delete": false}}, {"module": "Reports & Analytics", "subText": "Performance analytics, exports and PDF summary reports", "permissions": {"view": false, "print": false, "export": false}, "allowedActions": ["view", "export", "print"], "actionPermissions": {"reports.view": false, "reports.export_pdf": false, "reports.export_excel": false, "reports.print_reports": false}}, {"module": "Roles & Permissions", "subText": "Permission template matrix & access configuration", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false, "approve": false}, "allowedActions": ["view", "create", "edit", "delete", "assign", "approve"], "actionPermissions": {"roles.edit": false, "roles.view": false, "roles.create": false, "roles.delete": false, "roles.approve": false}}, {"module": "Students", "subText": "Enrolled student directory, ID cards and history", "permissions": {"edit": false, "view": false, "print": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "export", "print"], "actionPermissions": {"students.edit": false, "students.view": false, "students.create": false, "students.delete": false, "students.export": false, "students.view_history": false, "students.print_id_card": false}}, {"module": "Tasks & Calendar", "subText": "Staff schedule, reminders & task tracking", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete", "assign"], "actionPermissions": {"tasks.edit": false, "tasks.view": false, "tasks.create": false, "tasks.delete": false}}, {"module": "User Management", "subText": "Staff accounts, password resets & access rights control", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false, "export": false, "approve": false}, "allowedActions": ["view", "create", "edit", "delete", "assign", "approve", "export"], "actionPermissions": {"users.edit": false, "users.view": false, "users.assign": false, "users.create": false, "users.delete": false, "users.export": false, "users.activate": false, "users.deactivate": false, "users.reset_password": false}}, {"module": "WhatsApp", "subText": "Official WhatsApp messaging, templates & contacts management", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "assign", "export"], "actionPermissions": {"whatsapp.view": false, "whatsapp.send_message": false, "whatsapp.edit_template": false, "whatsapp.create_template": false, "whatsapp.delete_template": false, "whatsapp.export_contacts": false, "whatsapp.import_contacts": false, "whatsapp.manage_contacts": false, "whatsapp.manage_settings": false, "whatsapp.view_conversations": false, "whatsapp.send_template_message": false, "whatsapp.view_conversation_history": false}}]	2026-11-10 18:06:57.291	2026-11-12 05:17:55.259	2026-11-12 05:17:55.258
37d2f9d5-5cb9-4f15-9972-bebf745c2013	accountantt	manage the accounts	#635BFF	ACTIVE	3	0	Super Admin	[{"module": "Admissions", "subText": "Student application, approvals and enrollment portal", "permissions": {"edit": false, "view": false, "print": false, "create": false, "delete": false, "export": false, "approve": false}, "allowedActions": ["view", "create", "edit", "delete", "approve", "export", "print"], "actionPermissions": {"admissions.edit": false, "admissions.view": false, "admissions.cancel": false, "admissions.create": false, "admissions.delete": false, "admissions.export": false, "admissions.approve": false, "admissions.print_form": false, "admissions.generate_number": false}}, {"module": "Branch Settings", "subText": "Branch profile & system configuration parameters", "permissions": {"edit": false, "view": false}, "allowedActions": ["view", "edit"], "actionPermissions": {"settings.edit": false, "settings.view": false}}, {"module": "Branches", "subText": "Organization campus branches directory and setup", "permissions": {"edit": false, "view": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "export"], "actionPermissions": {"branches.edit": false, "branches.view": false, "branches.create": false, "branches.delete": false, "branches.export": false}}, {"module": "Communication", "subText": "SMS, Email & WhatsApp messaging logs", "permissions": {"view": false, "assign": false, "create": false, "export": false}, "allowedActions": ["view", "create", "assign", "export"], "actionPermissions": {"communication.view": false, "communication.assign": false, "communication.create": false, "communication.export": false}}, {"module": "Counseling", "subText": "Counseling & sessions schedule controls", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false, "approve": false}, "allowedActions": ["view", "create", "edit", "delete", "assign", "approve"], "actionPermissions": {"counseling.edit": false, "counseling.view": false, "counseling.assign": false, "counseling.create": false, "counseling.delete": false, "counseling.approve": false}}, {"module": "Dashboard", "subText": "Dashboard access and overview permissions", "permissions": {"view": true, "export": true}, "allowedActions": ["view", "export"], "actionPermissions": {"dashboard.view": true, "dashboard.export": true}}, {"module": "Documents", "subText": "Uploaded student certificates & files", "permissions": {"edit": false, "view": false, "create": false, "delete": false, "export": false, "approve": false}, "allowedActions": ["view", "create", "edit", "delete", "approve", "export"], "actionPermissions": {"documents.edit": false, "documents.view": false, "documents.create": false, "documents.delete": false, "documents.export": false, "documents.reject": false, "documents.verify": false, "documents.download": false}}, {"module": "Finance", "subText": "Fee payments, ledger & transaction records", "permissions": {"edit": true, "view": true, "print": true, "create": true, "delete": true, "export": true, "approve": true}, "allowedActions": ["view", "create", "edit", "delete", "approve", "export", "print"], "actionPermissions": {"finance.view": true, "finance.delete": true, "finance.refund": true, "finance.collect_fee": true, "finance.edit_payment": true, "finance.print_receipt": true, "finance.export_reports": true}}, {"module": "Follow-ups", "subText": "Follow-up management and log tracking", "permissions": {"edit": false, "view": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete"], "actionPermissions": {"followups.edit": false, "followups.view": false, "followups.create": false, "followups.delete": false}}, {"module": "Integrations", "subText": "API keys, webhooks and lead source integrations", "permissions": {"edit": false, "view": false}, "allowedActions": ["view", "edit"], "actionPermissions": {"integrations.view": false, "integrations.manage": false}}, {"module": "Lead Management", "subText": "Lead capture, assignment, timeline tracking & bulk entry", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "assign", "export"], "actionPermissions": {"leads.edit": false, "leads.view": false, "leads.assign": false, "leads.create": false, "leads.delete": false, "leads.export": false, "leads.import": false, "leads.bulk_add": false, "leads.transfer": false, "leads.add_single": false, "leads.view_timeline": false, "leads.merge_duplicates": false}}, {"module": "Masters", "subText": "Courses, batches, fee structures, lead sources & org setup", "permissions": {"edit": false, "view": false, "create": false, "delete": false, "export": false, "approve": false}, "allowedActions": ["view", "create", "edit", "delete", "approve", "export"], "actionPermissions": {"masters.edit": false, "masters.view": false, "masters.create": false, "masters.delete": false, "masters.activate": false, "masters.deactivate": false}}, {"module": "Meetings", "subText": "Campus visits and demo schedules", "permissions": {"edit": false, "view": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete"], "actionPermissions": {"meetings.edit": false, "meetings.view": false, "meetings.create": false, "meetings.delete": false}}, {"module": "Reports & Analytics", "subText": "Performance analytics, exports and PDF summary reports", "permissions": {"view": false, "print": false, "export": false}, "allowedActions": ["view", "export", "print"], "actionPermissions": {"reports.view": false, "reports.export_pdf": false, "reports.export_excel": false, "reports.print_reports": false}}, {"module": "Roles & Permissions", "subText": "Permission template matrix & access configuration", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false, "approve": false}, "allowedActions": ["view", "create", "edit", "delete", "assign", "approve"], "actionPermissions": {"roles.edit": false, "roles.view": false, "roles.create": false, "roles.delete": false, "roles.approve": false}}, {"module": "Students", "subText": "Enrolled student directory, ID cards and history", "permissions": {"edit": true, "view": true, "print": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "export", "print"], "actionPermissions": {"students.edit": true, "students.view": true, "students.create": false, "students.delete": false, "students.export": false, "students.view_history": true, "students.print_id_card": false}}, {"module": "Tasks & Calendar", "subText": "Staff schedule, reminders & task tracking", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete", "assign"], "actionPermissions": {"tasks.edit": false, "tasks.view": false, "tasks.create": false, "tasks.delete": false}}, {"module": "User Management", "subText": "Staff accounts, password resets & access rights control", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false, "export": false, "approve": false}, "allowedActions": ["view", "create", "edit", "delete", "assign", "approve", "export"], "actionPermissions": {"users.edit": false, "users.view": false, "users.assign": false, "users.create": false, "users.delete": false, "users.export": false, "users.activate": false, "users.deactivate": false, "users.reset_password": false}}, {"module": "WhatsApp", "subText": "Official WhatsApp messaging, templates & contacts management", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "assign", "export"], "actionPermissions": {"whatsapp.view": false, "whatsapp.send_message": false, "whatsapp.edit_template": false, "whatsapp.create_template": false, "whatsapp.delete_template": false, "whatsapp.export_contacts": false, "whatsapp.import_contacts": false, "whatsapp.manage_contacts": false, "whatsapp.manage_settings": false, "whatsapp.view_conversations": false, "whatsapp.send_template_message": false, "whatsapp.view_conversation_history": false}}]	2026-11-12 05:19:24.59	2026-11-12 05:19:24.59	\N
\.


--
-- Data for Name: permissions; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.permissions (id, module_id, name, action_key, description, is_default, status, created_at, updated_at, deleted_at) FROM stdin;
5afad93c-7e67-4e4e-80fc-d13c9bc514e1	ce7b6fdc-4d5d-45b8-b9c3-a80cbd821f92	View Dashboard	dashboard.view	Allows user to view dashboard overview & KPIs	t	ACTIVE	2026-09-29 09:54:20.288	2026-09-29 09:54:20.288	\N
2ec01ce9-cf71-4c3c-9206-b9f64fdce105	ce7b6fdc-4d5d-45b8-b9c3-a80cbd821f92	Export Dashboard	dashboard.export	Allows user to export dashboard summary reports	t	ACTIVE	2026-09-29 09:54:20.295	2026-09-29 09:54:20.295	\N
57fed9d7-13d9-4ccd-ae68-6d5e911526c3	f41685bc-00e7-41dc-b3a9-a5a96b0e4526	View WhatsApp	whatsapp.view	View WhatsApp integration overview	t	ACTIVE	2026-09-29 09:54:20.307	2026-09-29 09:54:20.307	\N
63b200f0-c526-45ea-bda2-290263f19e02	f41685bc-00e7-41dc-b3a9-a5a96b0e4526	Send Message	whatsapp.send_message	Send standard WhatsApp chat messages	t	ACTIVE	2026-09-29 09:54:20.313	2026-09-29 09:54:20.313	\N
83256400-c1c2-4e6a-863a-c80fcc1e84dc	f41685bc-00e7-41dc-b3a9-a5a96b0e4526	Send Template Message	whatsapp.send_template_message	Send pre-approved Meta WhatsApp templates	t	ACTIVE	2026-09-29 09:54:20.319	2026-09-29 09:54:20.319	\N
78fe3aaf-edd1-4a84-8f51-500be0eaca42	f41685bc-00e7-41dc-b3a9-a5a96b0e4526	View Conversations	whatsapp.view_conversations	Access active student and lead chat threads	t	ACTIVE	2026-09-29 09:54:20.324	2026-09-29 09:54:20.324	\N
dea80349-5b1b-40e2-a712-1e5bd8468bc1	f41685bc-00e7-41dc-b3a9-a5a96b0e4526	View Conversation History	whatsapp.view_conversation_history	Access archived conversation history	t	ACTIVE	2026-09-29 09:54:20.33	2026-09-29 09:54:20.33	\N
9f713c8a-5001-45ef-84b9-5301385e267e	f41685bc-00e7-41dc-b3a9-a5a96b0e4526	Create Template	whatsapp.create_template	Submit new Meta WhatsApp message template	f	ACTIVE	2026-09-29 09:54:20.336	2026-09-29 09:54:20.336	\N
fe1d3af2-50f4-48a0-9d92-428df6aa618a	f41685bc-00e7-41dc-b3a9-a5a96b0e4526	Edit Template	whatsapp.edit_template	Modify draft WhatsApp message templates	f	ACTIVE	2026-09-29 09:54:20.342	2026-09-29 09:54:20.342	\N
38284e8c-47e9-4763-b08b-4695745398d3	f41685bc-00e7-41dc-b3a9-a5a96b0e4526	Delete Template	whatsapp.delete_template	Remove WhatsApp message template	f	ACTIVE	2026-09-29 09:54:20.346	2026-09-29 09:54:20.346	\N
752e53ff-92c7-44b3-9073-dccc5192ce44	f41685bc-00e7-41dc-b3a9-a5a96b0e4526	Manage Contacts	whatsapp.manage_contacts	Manage WhatsApp contact directory	t	ACTIVE	2026-09-29 09:54:20.351	2026-09-29 09:54:20.351	\N
62f85bba-bf4d-4129-8936-288d4b09bad2	f41685bc-00e7-41dc-b3a9-a5a96b0e4526	Import Contacts	whatsapp.import_contacts	Import contacts for WhatsApp broadcasts	f	ACTIVE	2026-09-29 09:54:20.357	2026-09-29 09:54:20.357	\N
68190433-ba87-4a7b-911e-d6427e58c8bf	f41685bc-00e7-41dc-b3a9-a5a96b0e4526	Export Contacts	whatsapp.export_contacts	Export WhatsApp contact lists	f	ACTIVE	2026-09-29 09:54:20.361	2026-09-29 09:54:20.361	\N
73558bba-9d72-40f0-bb64-20863365f585	f41685bc-00e7-41dc-b3a9-a5a96b0e4526	Manage WhatsApp Settings	whatsapp.manage_settings	Configure WhatsApp Business API & Webhook settings	f	ACTIVE	2026-09-29 09:54:20.367	2026-09-29 09:54:20.367	\N
b89b063c-2bf9-4d7f-9489-7e47af66e014	f5164a16-e36b-4cfb-8750-a63d89563b82	View Users	users.view	Access staff and system user directory	t	ACTIVE	2026-09-29 09:54:20.38	2026-09-29 09:54:20.38	\N
82e6c014-a748-4043-bf45-ceef69b2fb5e	f5164a16-e36b-4cfb-8750-a63d89563b82	Create Users	users.create	Add new staff user accounts	t	ACTIVE	2026-09-29 09:54:20.384	2026-09-29 09:54:20.384	\N
5b470315-8bd2-4b25-a1d1-da8354287631	f5164a16-e36b-4cfb-8750-a63d89563b82	Edit Users	users.edit	Update user profiles and roles	t	ACTIVE	2026-09-29 09:54:20.388	2026-09-29 09:54:20.388	\N
3ee41087-6e3b-4920-93af-375c06a0c928	f5164a16-e36b-4cfb-8750-a63d89563b82	Activate Users	users.activate	Activate user access	t	ACTIVE	2026-09-29 09:54:20.393	2026-09-29 09:54:20.393	\N
a2806452-61e8-4e7c-b4cb-d13b1bdb07c9	f5164a16-e36b-4cfb-8750-a63d89563b82	Deactivate Users	users.deactivate	Deactivate staff account access	f	ACTIVE	2026-09-29 09:54:20.396	2026-09-29 09:54:20.396	\N
98752b50-8181-45c9-8e9a-df4fa130b6d2	f5164a16-e36b-4cfb-8750-a63d89563b82	Reset Password	users.reset_password	Trigger user password reset	t	ACTIVE	2026-09-29 09:54:20.398	2026-09-29 09:54:20.398	\N
a581329f-aaf5-4088-a9c2-b0a19a882a13	c4f30beb-ffd4-4a9c-be09-389829fa67b7	View Leads	leads.view	Access lead lists and profiles	t	ACTIVE	2026-09-29 09:54:20.406	2026-09-29 09:54:20.406	\N
1d7e84bf-f6f9-4eef-b903-7bcbc5fe5ade	c4f30beb-ffd4-4a9c-be09-389829fa67b7	Create Lead	leads.create	Create individual lead records	t	ACTIVE	2026-09-29 09:54:20.409	2026-09-29 09:54:20.409	\N
acc8db8c-958b-4df9-8bbb-f9452cc7875c	c4f30beb-ffd4-4a9c-be09-389829fa67b7	Edit Lead	leads.edit	Modify lead details and status	t	ACTIVE	2026-09-29 09:54:20.412	2026-09-29 09:54:20.412	\N
52e11ecb-df1f-4809-a5c3-27b2863c6134	c4f30beb-ffd4-4a9c-be09-389829fa67b7	Delete Lead	leads.delete	Permanently remove lead records	f	ACTIVE	2026-09-29 09:54:20.415	2026-09-29 09:54:20.415	\N
577fb9ef-6584-478d-b13f-b2faeb9fd6f4	c4f30beb-ffd4-4a9c-be09-389829fa67b7	Assign Lead	leads.assign	Assign leads to counselors or telecallers	t	ACTIVE	2026-09-29 09:54:20.418	2026-09-29 09:54:20.418	\N
66a0d27e-1137-437f-bd12-1e4b54189500	c4f30beb-ffd4-4a9c-be09-389829fa67b7	Transfer Lead	leads.transfer	Transfer lead ownership across staff or branches	t	ACTIVE	2026-09-29 09:54:20.42	2026-09-29 09:54:20.42	\N
e003dc02-2c1a-4311-a4fb-b684bd95b0ba	c4f30beb-ffd4-4a9c-be09-389829fa67b7	Import Leads	leads.import	Bulk import leads from CSV/Excel	f	ACTIVE	2026-09-29 09:54:20.423	2026-09-29 09:54:20.423	\N
8a186187-200d-475a-b9a4-732a2a8e25b2	c4f30beb-ffd4-4a9c-be09-389829fa67b7	Export Leads	leads.export	Export lead directory records	f	ACTIVE	2026-09-29 09:54:20.425	2026-09-29 09:54:20.425	\N
08d1f2a3-cb98-4e22-922e-2ba06c9c2894	c4f30beb-ffd4-4a9c-be09-389829fa67b7	Merge Duplicates	leads.merge_duplicates	Detect and merge duplicate lead profiles	f	ACTIVE	2026-09-29 09:54:20.427	2026-09-29 09:54:20.427	\N
6ad1b157-74bd-4f49-b1bd-7202b41ceacd	c4f30beb-ffd4-4a9c-be09-389829fa67b7	View Lead Timeline	leads.view_timeline	View audit activity timeline for leads	t	ACTIVE	2026-09-29 09:54:20.429	2026-09-29 09:54:20.429	\N
500b21ef-918b-44e5-afe4-cd9c0cb675c1	c4f30beb-ffd4-4a9c-be09-389829fa67b7	Add Single Lead	leads.add_single	Quick entry for a single lead	t	ACTIVE	2026-09-29 09:54:20.431	2026-09-29 09:54:20.431	\N
7d8ac9ab-adce-4749-92e8-5d9a37a04bca	c4f30beb-ffd4-4a9c-be09-389829fa67b7	Bulk Add Leads	leads.bulk_add	Batch entry for multiple leads	t	ACTIVE	2026-09-29 09:54:20.433	2026-09-29 09:54:20.433	\N
8cfc6f78-3610-4ce8-8589-155d64600ff1	2c1875b3-c9a4-4636-962d-dd71f1c1f491	View Admissions	admissions.view	Access student admission applications	t	ACTIVE	2026-09-29 09:54:20.442	2026-09-29 09:54:20.442	\N
df51b8ae-04f8-4c13-8098-247dd2384ed8	2c1875b3-c9a4-4636-962d-dd71f1c1f491	Create Admission	admissions.create	Submit new student admission	t	ACTIVE	2026-09-29 09:54:20.444	2026-09-29 09:54:20.444	\N
affa0c7d-497e-48e1-82f2-32f2170c7227	2c1875b3-c9a4-4636-962d-dd71f1c1f491	Edit Admission	admissions.edit	Update application details	t	ACTIVE	2026-09-29 09:54:20.446	2026-09-29 09:54:20.446	\N
2a00a51d-b343-4477-bcc4-4e14a3d7ad14	2c1875b3-c9a4-4636-962d-dd71f1c1f491	Approve Admission	admissions.approve	Formally approve student admission	t	ACTIVE	2026-09-29 09:54:20.448	2026-09-29 09:54:20.448	\N
96b080dd-7942-4a70-9882-540190e00c82	2c1875b3-c9a4-4636-962d-dd71f1c1f491	Cancel Admission	admissions.cancel	Cancel or reject admission application	f	ACTIVE	2026-09-29 09:54:20.451	2026-09-29 09:54:20.451	\N
62a965aa-6bb9-48db-ab21-b765bff3fd68	2c1875b3-c9a4-4636-962d-dd71f1c1f491	Print Admission Form	admissions.print_form	Print filled application form PDF	t	ACTIVE	2026-09-29 09:54:20.454	2026-09-29 09:54:20.454	\N
fb4c32dc-baa7-4da8-a4e7-a2f76776252c	2c1875b3-c9a4-4636-962d-dd71f1c1f491	Generate Admission Number	admissions.generate_number	Auto-generate official student admission number	t	ACTIVE	2026-09-29 09:54:20.456	2026-09-29 09:54:20.456	\N
83456d73-14b0-4a42-b0f8-173427ddf741	340be8a6-ec66-45f5-b40b-dbc73d1d7113	View Students	students.view	Browse enrolled student directory	t	ACTIVE	2026-09-29 09:54:20.463	2026-09-29 09:54:20.463	\N
e21c88d0-705c-4152-84d6-1f37154c8e6e	340be8a6-ec66-45f5-b40b-dbc73d1d7113	Edit Student	students.edit	Update student academic and personal profiles	t	ACTIVE	2026-09-29 09:54:20.466	2026-09-29 09:54:20.466	\N
c263289d-035d-4b18-9270-7f3064ae3cf6	340be8a6-ec66-45f5-b40b-dbc73d1d7113	Print ID Card	students.print_id_card	Generate and print official student ID card	t	ACTIVE	2026-09-29 09:54:20.468	2026-09-29 09:54:20.468	\N
8b79737b-ce0b-4b0a-9e17-826ff8097bba	340be8a6-ec66-45f5-b40b-dbc73d1d7113	View Student History	students.view_history	View full academic and payment history	t	ACTIVE	2026-09-29 09:54:20.471	2026-09-29 09:54:20.471	\N
0790d427-0894-4f0f-a88c-31ce66771bf5	64c56f86-1510-4c3b-9e71-d8d62b24a569	View Payments	finance.view	View fee payments and ledger transactions	t	ACTIVE	2026-09-29 09:54:20.477	2026-09-29 09:54:20.477	\N
9154184b-3b7e-49fd-b044-a7f6f78ecc63	64c56f86-1510-4c3b-9e71-d8d62b24a569	Collect Fee	finance.collect_fee	Collect student fee payment	t	ACTIVE	2026-09-29 09:54:20.479	2026-09-29 09:54:20.479	\N
07d6d181-af40-40bf-97a3-1ce61b05b8ed	64c56f86-1510-4c3b-9e71-d8d62b24a569	Edit Payment	finance.edit_payment	Modify transaction details or discount notes	t	ACTIVE	2026-09-29 09:54:20.481	2026-09-29 09:54:20.481	\N
a507f056-5aa6-43ac-a5f0-2cfa9a0aa74e	64c56f86-1510-4c3b-9e71-d8d62b24a569	Refund	finance.refund	Process fee refund or credit note	f	ACTIVE	2026-09-29 09:54:20.484	2026-09-29 09:54:20.484	\N
2b97dd77-c84a-430d-8579-be8e1dd1a8af	64c56f86-1510-4c3b-9e71-d8d62b24a569	Print Receipt	finance.print_receipt	Generate and print fee payment receipt	t	ACTIVE	2026-09-29 09:54:20.487	2026-09-29 09:54:20.487	\N
c794a0bd-f7c9-424b-9715-a94ce192cacc	64c56f86-1510-4c3b-9e71-d8d62b24a569	Export Reports	finance.export_reports	Export financial statement reports	f	ACTIVE	2026-09-29 09:54:20.489	2026-09-29 09:54:20.489	\N
f4d12c8f-1b95-4eff-8205-764eefb35f76	8b6e0620-0c13-4587-bb08-fdbf6af85d68	View Reports	reports.view	Access executive reports dashboard	t	ACTIVE	2026-09-29 09:54:20.494	2026-09-29 09:54:20.494	\N
f0e746ea-adc1-4342-9949-4782fbc11577	8b6e0620-0c13-4587-bb08-fdbf6af85d68	Export Excel	reports.export_excel	Export analytical data in Excel workbook format	t	ACTIVE	2026-09-29 09:54:20.497	2026-09-29 09:54:20.497	\N
844c5856-bdbe-41fc-b5d9-eacc1cb98c7d	8b6e0620-0c13-4587-bb08-fdbf6af85d68	Export PDF	reports.export_pdf	Export analytical reports in PDF document format	t	ACTIVE	2026-09-29 09:54:20.5	2026-09-29 09:54:20.5	\N
bac5097a-d88b-457d-8bf5-631da8349f7e	8b6e0620-0c13-4587-bb08-fdbf6af85d68	Print Reports	reports.print_reports	Print summary reports	t	ACTIVE	2026-09-29 09:54:20.503	2026-09-29 09:54:20.503	\N
1d42c7f6-0d80-44c5-b56d-47ab39f4ea5f	551304a2-e2a0-4d6c-af6a-c7595bc95e08	View Masters	masters.view	View master data tables (Courses, Batches, Fee Structures, Lead Sources, etc.)	t	ACTIVE	2026-09-29 09:54:20.523	2026-09-29 09:54:20.523	\N
432c6f04-e57c-4237-ac13-f3b2c881ac2f	551304a2-e2a0-4d6c-af6a-c7595bc95e08	Create Master Data	masters.create	Create new master records	t	ACTIVE	2026-09-29 09:54:20.535	2026-09-29 09:54:20.535	\N
c23732fd-a48c-4728-b046-4bed7d443940	551304a2-e2a0-4d6c-af6a-c7595bc95e08	Edit Master Data	masters.edit	Update existing master configurations	t	ACTIVE	2026-09-29 09:54:20.547	2026-09-29 09:54:20.547	\N
336e9a7a-4edb-415f-9e42-17c0561bc073	551304a2-e2a0-4d6c-af6a-c7595bc95e08	Delete Master Data	masters.delete	Delete master data records	f	ACTIVE	2026-09-29 09:54:20.554	2026-09-29 09:54:20.554	\N
16047be7-5175-4003-9bd9-7757041f92c9	551304a2-e2a0-4d6c-af6a-c7595bc95e08	Activate Master Data	masters.activate	Activate master record status	t	ACTIVE	2026-09-29 09:54:20.564	2026-09-29 09:54:20.564	\N
6ada7b85-4267-4aa3-962d-9c05b15ed825	551304a2-e2a0-4d6c-af6a-c7595bc95e08	Deactivate Master Data	masters.deactivate	Deactivate master record status	f	ACTIVE	2026-09-29 09:54:20.57	2026-09-29 09:54:20.57	\N
8677b197-dbfe-4ba2-b4fe-f494d87af8af	ecc31509-6098-406c-a2e0-62036c2f0c84	View Follow-ups	followups.view	View scheduled call list	t	ACTIVE	2026-09-29 09:54:20.595	2026-09-29 09:54:20.595	\N
5e4a360b-661a-41df-a013-8282d2c1f82d	ecc31509-6098-406c-a2e0-62036c2f0c84	Schedule Call	followups.create	Add new follow-up reminder	t	ACTIVE	2026-09-29 09:54:20.612	2026-09-29 09:54:20.612	\N
e6f0bc78-1b3b-447a-a6ed-43ead2c0ff0c	ecc31509-6098-406c-a2e0-62036c2f0c84	Log Outcome	followups.edit	Update follow-up call result	t	ACTIVE	2026-09-29 09:54:20.62	2026-09-29 09:54:20.62	\N
01ced4d3-6b58-4f22-91cb-acb9abd93bc1	ecc31509-6098-406c-a2e0-62036c2f0c84	Delete Scheduled	followups.delete	Remove follow-up schedule	f	ACTIVE	2026-09-29 09:54:20.638	2026-09-29 09:54:20.638	\N
507b5cb7-666a-4a1e-bcc4-46388c8577f7	89b66385-1880-458c-92ed-e8f8bef03ff6	View Sessions	counseling.view	View counseling appointments	t	ACTIVE	2026-09-29 09:54:20.665	2026-09-29 09:54:20.665	\N
c877a6df-6ccd-4507-bbb0-e77ea24d3bd4	89b66385-1880-458c-92ed-e8f8bef03ff6	Schedule Counseling	counseling.create	Book new counseling session	t	ACTIVE	2026-09-29 09:54:20.694	2026-09-29 09:54:20.694	\N
cf90e9e0-fe6b-4a88-b510-41b1c8688388	89b66385-1880-458c-92ed-e8f8bef03ff6	Update Notes	counseling.edit	Add session feedback notes	t	ACTIVE	2026-09-29 09:54:20.711	2026-09-29 09:54:20.711	\N
2643be60-75fd-4803-ae94-98da2311c780	89b66385-1880-458c-92ed-e8f8bef03ff6	Assign Counselor	counseling.assign	Assign student to counselor	t	ACTIVE	2026-09-29 09:54:20.718	2026-09-29 09:54:20.718	\N
5d8d95f4-de50-451a-9d7d-e52d673c5228	8ec6cbc7-506d-4e5b-89c9-9e3a9c7d9420	View Files	documents.view	View uploaded documents	t	ACTIVE	2026-09-29 09:54:20.741	2026-09-29 09:54:20.741	\N
c17bc9f4-9d7d-4035-95b0-da40dfbe340c	8ec6cbc7-506d-4e5b-89c9-9e3a9c7d9420	Upload Document	documents.create	Attach certificates & files	t	ACTIVE	2026-09-29 09:54:20.747	2026-09-29 09:54:20.747	\N
98729eb1-21a4-40e3-b577-a4236a0cc008	8ec6cbc7-506d-4e5b-89c9-9e3a9c7d9420	Delete Document	documents.delete	Delete uploaded file	f	ACTIVE	2026-09-29 09:54:20.755	2026-09-29 09:54:20.755	\N
cfc73767-7a7f-4659-806f-d37c589d568f	8ec6cbc7-506d-4e5b-89c9-9e3a9c7d9420	Download Archive	documents.export	Download document zip	f	ACTIVE	2026-09-29 09:54:20.761	2026-09-29 09:54:20.761	\N
8219ee56-7132-40dc-88fe-8b50a50fc3e2	d9cb1dcc-6697-4b4c-80eb-c9cbfd8942bf	View Message Logs	communication.view	Read outgoing communications	t	ACTIVE	2026-09-29 09:54:20.777	2026-09-29 09:54:20.777	\N
52ef6653-7b82-4c94-9a1f-a9b0ff4a667a	d9cb1dcc-6697-4b4c-80eb-c9cbfd8942bf	Send Campaign	communication.create	Dispatch broadcast message	t	ACTIVE	2026-09-29 09:54:20.784	2026-09-29 09:54:20.784	\N
9692ecf1-3c95-4fb9-bf98-bed1d9621bcf	d9cb1dcc-6697-4b4c-80eb-c9cbfd8942bf	Assign Template	communication.assign	Assign message template	t	ACTIVE	2026-09-29 09:54:20.791	2026-09-29 09:54:20.791	\N
beb2d424-c4e7-4d1e-8308-e383ca892001	d9cb1dcc-6697-4b4c-80eb-c9cbfd8942bf	Export Logs	communication.export	Download delivery reports	f	ACTIVE	2026-09-29 09:54:20.8	2026-09-29 09:54:20.8	\N
2810732d-d578-463b-af1f-912e35197222	0b92e82b-fc9c-4b12-9aab-1c56e5c2ee56	View Calendar	tasks.view	Access staff calendar	t	ACTIVE	2026-09-29 09:54:20.817	2026-09-29 09:54:20.817	\N
b1599eaa-0327-420e-b98a-993ab1e23601	0b92e82b-fc9c-4b12-9aab-1c56e5c2ee56	Create Task	tasks.create	Assign new reminder/task	t	ACTIVE	2026-09-29 09:54:20.824	2026-09-29 09:54:20.824	\N
c96e2ea4-a7a6-41aa-87e6-710300840def	0b92e82b-fc9c-4b12-9aab-1c56e5c2ee56	Update Task	tasks.edit	Change task status	t	ACTIVE	2026-09-29 09:54:20.831	2026-09-29 09:54:20.831	\N
032c9ba3-d853-4d5b-9f4a-d6ead26f077f	0b92e82b-fc9c-4b12-9aab-1c56e5c2ee56	Delete Task	tasks.delete	Remove completed task	f	ACTIVE	2026-09-29 09:54:20.837	2026-09-29 09:54:20.837	\N
9bf16084-b286-4e00-acd1-9d0af0679aeb	68158962-eee0-4ca3-a11c-478117d651b3	View Meetings	meetings.view	View campus visit schedules	t	ACTIVE	2026-09-29 09:54:20.856	2026-09-29 09:54:20.856	\N
dda3dfd4-67a2-4f67-954a-fa7ca15f5890	68158962-eee0-4ca3-a11c-478117d651b3	Book Visit	meetings.create	Schedule campus visit	t	ACTIVE	2026-09-29 09:54:20.862	2026-09-29 09:54:20.862	\N
2ce8ac7f-9bd9-4b60-be23-82c9f742f3dc	68158962-eee0-4ca3-a11c-478117d651b3	Reschedule	meetings.edit	Modify meeting time & venue	t	ACTIVE	2026-09-29 09:54:20.871	2026-09-29 09:54:20.871	\N
7c9f5464-06ba-4aa3-b53a-f2ceb07f407e	68158962-eee0-4ca3-a11c-478117d651b3	Cancel Meeting	meetings.delete	Delete meeting booking	f	ACTIVE	2026-09-29 09:54:20.877	2026-09-29 09:54:20.877	\N
c246a2cc-1609-49d3-b722-d23b20b9a1c6	f33cb851-aa5a-4ac0-819b-ff4f0bfa1a9d	View Matrix	roles.view	View role permission matrix	t	ACTIVE	2026-09-29 09:54:20.893	2026-09-29 09:54:20.893	\N
43a4ad81-c0c6-4e4c-a5e5-b8ed02931e90	f33cb851-aa5a-4ac0-819b-ff4f0bfa1a9d	Create Template	roles.create	Create custom permission template	t	ACTIVE	2026-09-29 09:54:20.899	2026-09-29 09:54:20.899	\N
18b4e62d-2ff4-4d9e-9235-4aa2f96d36d0	f33cb851-aa5a-4ac0-819b-ff4f0bfa1a9d	Edit Matrix	roles.edit	Modify permission checkboxes	t	ACTIVE	2026-09-29 09:54:20.906	2026-09-29 09:54:20.906	\N
a27880f9-c65e-4b52-a11c-c03d9a4e1e8e	f33cb851-aa5a-4ac0-819b-ff4f0bfa1a9d	Delete Template	roles.delete	Delete permission template	f	ACTIVE	2026-09-29 09:54:20.913	2026-09-29 09:54:20.913	\N
4dcbf0dd-709f-4987-96f7-db3815a06c3b	f33cb851-aa5a-4ac0-819b-ff4f0bfa1a9d	Approve Override	roles.approve	Approve custom permission override	t	ACTIVE	2026-09-29 09:54:20.92	2026-09-29 09:54:20.92	\N
91671b14-430d-4602-bd30-4ffb2c006826	00eaefd9-7444-4e39-89c9-3e874aefc34d	View Branch Info	settings.view	View branch settings	t	ACTIVE	2026-09-29 09:54:20.936	2026-09-29 09:54:20.936	\N
815965ac-60fd-4c17-b385-8c12e28ccd76	00eaefd9-7444-4e39-89c9-3e874aefc34d	Edit Branch Configuration	settings.edit	Modify branch details	t	ACTIVE	2026-09-29 09:54:20.944	2026-09-29 09:54:20.944	\N
79581fdd-b1d3-446d-8a14-9bafe8b46828	f5164a16-e36b-4cfb-8750-a63d89563b82	Delete Users	users.delete	Soft-delete staff user accounts	f	ACTIVE	2026-11-10 10:13:04.217	2026-11-10 10:13:04.217	\N
c669d0fe-83a1-47cf-85f0-13d8ff44dbf4	f5164a16-e36b-4cfb-8750-a63d89563b82	Assign Users	users.assign	Assign roles and templates to users	t	ACTIVE	2026-11-10 10:13:04.238	2026-11-10 10:13:04.238	\N
fdf463bf-fe46-44a7-a1eb-e740f761c1bb	f5164a16-e36b-4cfb-8750-a63d89563b82	Export Users	users.export	Export user directory to Excel/CSV	f	ACTIVE	2026-11-10 10:13:04.24	2026-11-10 10:13:04.24	\N
a1ddf2b2-dcf7-4987-b3de-203f3bf9eca4	2c1875b3-c9a4-4636-962d-dd71f1c1f491	Delete Admission	admissions.delete	Delete admission records	f	ACTIVE	2026-11-10 10:13:04.273	2026-11-10 10:13:04.273	\N
8c9202f9-7fb0-46de-b406-be0f320fbcc8	2c1875b3-c9a4-4636-962d-dd71f1c1f491	Export Admissions	admissions.export	Export admission records	f	ACTIVE	2026-11-10 10:13:04.276	2026-11-10 10:13:04.276	\N
43edfa58-f404-4900-a9a9-8d9ce9fc8027	340be8a6-ec66-45f5-b40b-dbc73d1d7113	Create Student	students.create	Register new enrolled student profile	t	ACTIVE	2026-11-10 10:13:04.288	2026-11-10 10:13:04.288	\N
feffd28e-2a0d-485a-91dd-817aa02ea073	340be8a6-ec66-45f5-b40b-dbc73d1d7113	Delete Student	students.delete	Delete student profile	f	ACTIVE	2026-11-10 10:13:04.297	2026-11-10 10:13:04.297	\N
d4462f9f-ed25-4bda-aefe-99ba9921b9d4	340be8a6-ec66-45f5-b40b-dbc73d1d7113	Export Students	students.export	Export student directory	f	ACTIVE	2026-11-10 10:13:04.3	2026-11-10 10:13:04.3	\N
4041f56d-7e83-491e-8d48-8907e2be618c	64c56f86-1510-4c3b-9e71-d8d62b24a569	Delete Payment	finance.delete	Delete fee payment transaction	f	ACTIVE	2026-11-10 10:13:04.321	2026-11-10 10:13:04.321	\N
c5ea93f9-c91e-46b3-a1e5-cd69b14f8c41	89b66385-1880-458c-92ed-e8f8bef03ff6	Delete Counseling	counseling.delete	Remove counseling session	f	ACTIVE	2026-11-10 10:13:04.391	2026-11-10 10:13:04.391	\N
a7962577-9370-4ad6-807d-a06930e23f67	89b66385-1880-458c-92ed-e8f8bef03ff6	Approve Counseling	counseling.approve	Complete or approve counseling outcome	f	ACTIVE	2026-11-10 10:13:04.396	2026-11-10 10:13:04.396	\N
3f99cac0-cd8c-410b-8080-a6f3aea0e60c	8ec6cbc7-506d-4e5b-89c9-9e3a9c7d9420	Edit Document	documents.edit	Update or replace document details	t	ACTIVE	2026-11-10 10:13:04.41	2026-11-10 10:13:04.41	\N
45f7fc71-8fcb-4ac9-a2cc-699623012589	8ec6cbc7-506d-4e5b-89c9-9e3a9c7d9420	Verify Document	documents.verify	Mark uploaded document as verified	t	ACTIVE	2026-11-10 10:13:04.418	2026-11-10 10:13:04.418	\N
a452d346-4f5c-43b9-bc61-bc4a427a5b13	8ec6cbc7-506d-4e5b-89c9-9e3a9c7d9420	Reject Document	documents.reject	Reject uploaded document with reason	f	ACTIVE	2026-11-10 10:13:04.421	2026-11-10 10:13:04.421	\N
6bcce128-f71d-42c6-9591-a9ee0313a21d	8ec6cbc7-506d-4e5b-89c9-9e3a9c7d9420	Download Document	documents.download	Download individual student document	t	ACTIVE	2026-11-10 10:13:04.427	2026-11-10 10:13:04.427	\N
b27bbdd1-20e3-4d75-b8ae-38866f93e338	a3c69848-4d4f-4b68-ae02-5dad64e10f74	View Branches	branches.view	View branch list & details	t	ACTIVE	2026-11-10 10:13:04.474	2026-11-10 10:13:04.474	\N
fe21608c-9a51-4709-a63d-bdcedd648b46	a3c69848-4d4f-4b68-ae02-5dad64e10f74	Create Branch	branches.create	Create new campus branch	f	ACTIVE	2026-11-10 10:13:04.477	2026-11-10 10:13:04.477	\N
d7cbe4c9-8361-4fd7-b504-0bb00a418af4	a3c69848-4d4f-4b68-ae02-5dad64e10f74	Edit Branch	branches.edit	Modify branch details & status	f	ACTIVE	2026-11-10 10:13:04.479	2026-11-10 10:13:04.479	\N
94c22eef-68f4-455b-a7f1-51d3bee02bcb	a3c69848-4d4f-4b68-ae02-5dad64e10f74	Delete Branch	branches.delete	Remove branch record	f	ACTIVE	2026-11-10 10:13:04.482	2026-11-10 10:13:04.482	\N
d91a22d6-44e5-44d8-a5ff-3506231d23dd	a3c69848-4d4f-4b68-ae02-5dad64e10f74	Export Branches	branches.export	Export branches Excel workbook	f	ACTIVE	2026-11-10 10:13:04.486	2026-11-10 10:13:04.486	\N
96e01ebd-1ff5-470a-bb1d-3d2e73c93421	646ed4c4-d8d8-43ef-9945-73fad0c7a573	View Integrations	integrations.view	View connected integrations & API keys	t	ACTIVE	2026-11-10 10:13:04.496	2026-11-10 10:13:04.496	\N
dd7586bb-e640-4ba5-8b01-e0fb2b0b49af	646ed4c4-d8d8-43ef-9945-73fad0c7a573	Manage Integrations	integrations.manage	Create, rotate or toggle integrations & API keys	f	ACTIVE	2026-11-10 10:13:04.499	2026-11-10 10:13:04.499	\N
\.


--
-- Data for Name: subscription_plans; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.subscription_plans (id, name, description, billing_type, price, billing_cycle, max_branches, max_users, max_lead_entry_users, max_leads, features, status, created_at, updated_at, deleted_at, module_entitlements) FROM stdin;
e2798447-7abd-4357-a1c8-7c625e180e25	Starter	Ideal for single branch educational institutes starting digital CRM workflow.	Recurring	18000.00	Annual	1	10	3	2500	{"1 Branch","10 System Users","Lead Management","Basic Reports","Email Support"}	ACTIVE	2026-09-29 09:55:38.191	2026-09-29 09:55:38.191	\N	\N
b3c27f4d-64c9-4bb7-b77d-db9d21e905de	Professional	Designed for growing multi-campus institutions with advanced telecalling & admissions.	Recurring	45000.00	Annual	5	50	15	25000	{"Up to 5 Branches","50 System Users","Telecalling & Follow-ups","Admission Wizard","WhatsApp Integration","Advanced Analytics"}	ACTIVE	2026-09-29 09:55:38.191	2026-09-29 09:55:38.191	\N	\N
e6d47e61-b960-480c-82ba-152c1bbbc783	Enterprise	Complete multi-organization custom CRM package with unlimited scale & dedicated SLA.	Recurring	95000.00	Annual	20	250	50	100000	{"Up to 20 Branches","250 System Users","Multi-tenant Isolation","Custom API & Webhooks","Dedicated Account Manager","24/7 SLA Support"}	ACTIVE	2026-09-29 09:55:38.191	2026-09-29 09:55:38.191	\N	\N
\.


--
-- Data for Name: subscriptions; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.subscriptions (id, organization_id, plan_id, start_date, end_date, amount, billing_cycle, status, created_at, updated_at, deleted_at) FROM stdin;
06d3a548-1627-47a7-98f9-076e55099dc4	5be7f91b-bed9-41e4-8fac-2c1cbf81d1b3	e6d47e61-b960-480c-82ba-152c1bbbc783	2026-09-29 00:00:00	2027-09-29 00:00:00	95000.00	Annual	ACTIVE	2026-09-29 18:04:10.339	2026-09-29 18:04:10.339	\N
\.


--
-- Data for Name: system_modules; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.system_modules (id, name, sub_text, icon, is_system, status, role_usage, created_at, updated_at, deleted_at) FROM stdin;
68158962-eee0-4ca3-a11c-478117d651b3	Meetings	Campus visits and demo schedules	Calendar	t	ACTIVE	0	2026-09-29 09:54:20.845	2026-11-10 10:12:04.741	\N
f33cb851-aa5a-4ac0-819b-ff4f0bfa1a9d	Roles & Permissions	Permission template matrix & access configuration	Shield	t	ACTIVE	0	2026-09-29 09:54:20.884	2026-11-10 10:12:04.775	\N
00eaefd9-7444-4e39-89c9-3e874aefc34d	Branch Settings	Branch profile & system configuration parameters	Shield	t	ACTIVE	0	2026-09-29 09:54:20.927	2026-11-10 10:12:04.798	\N
ce7b6fdc-4d5d-45b8-b9c3-a80cbd821f92	Dashboard	Dashboard access and overview permissions	LayoutDashboard	t	ACTIVE	0	2026-09-29 09:54:20.268	2026-11-10 10:12:04.512	\N
a3c69848-4d4f-4b68-ae02-5dad64e10f74	Branches	Organization campus branches directory and setup	Building2	t	ACTIVE	0	2026-11-10 10:13:04.466	2026-11-10 10:13:04.466	\N
646ed4c4-d8d8-43ef-9945-73fad0c7a573	Integrations	API keys, webhooks and lead source integrations	Blocks	t	ACTIVE	0	2026-11-10 10:13:04.489	2026-11-10 10:13:04.489	\N
f41685bc-00e7-41dc-b3a9-a5a96b0e4526	WhatsApp	Official WhatsApp messaging, templates & contacts management	MessageSquare	t	ACTIVE	0	2026-09-29 09:54:20.299	2026-11-10 10:12:04.524	\N
f5164a16-e36b-4cfb-8750-a63d89563b82	User Management	Staff accounts, password resets & access rights control	User	t	ACTIVE	0	2026-09-29 09:54:20.373	2026-11-10 10:12:04.545	\N
c4f30beb-ffd4-4a9c-be09-389829fa67b7	Lead Management	Lead capture, assignment, timeline tracking & bulk entry	Target	t	ACTIVE	0	2026-09-29 09:54:20.401	2026-11-10 10:12:04.557	\N
2c1875b3-c9a4-4636-962d-dd71f1c1f491	Admissions	Student application, approvals and enrollment portal	GraduationCap	t	ACTIVE	0	2026-09-29 09:54:20.437	2026-11-10 10:12:04.587	\N
340be8a6-ec66-45f5-b40b-dbc73d1d7113	Students	Enrolled student directory, ID cards and history	UsersRound	t	ACTIVE	0	2026-09-29 09:54:20.459	2026-11-10 10:12:04.615	\N
64c56f86-1510-4c3b-9e71-d8d62b24a569	Finance	Fee payments, ledger & transaction records	CreditCard	t	ACTIVE	0	2026-09-29 09:54:20.473	2026-11-10 10:12:04.63	\N
8b6e0620-0c13-4587-bb08-fdbf6af85d68	Reports & Analytics	Performance analytics, exports and PDF summary reports	ClipboardList	t	ACTIVE	0	2026-09-29 09:54:20.491	2026-11-10 10:12:04.658	\N
551304a2-e2a0-4d6c-af6a-c7595bc95e08	Masters	Courses, batches, fee structures, lead sources & org setup	GraduationCap	t	ACTIVE	0	2026-09-29 09:54:20.51	2026-11-10 10:12:04.674	\N
ecc31509-6098-406c-a2e0-62036c2f0c84	Follow-ups	Follow-up management and log tracking	MessageSquare	t	ACTIVE	0	2026-09-29 09:54:20.579	2026-11-10 10:12:04.69	\N
89b66385-1880-458c-92ed-e8f8bef03ff6	Counseling	Counseling & sessions schedule controls	User	t	ACTIVE	0	2026-09-29 09:54:20.653	2026-11-10 10:12:04.705	\N
d9cb1dcc-6697-4b4c-80eb-c9cbfd8942bf	Communication	SMS, Email & WhatsApp messaging logs	MessageSquare	t	ACTIVE	0	2026-09-29 09:54:20.768	2026-10-28 04:38:10.385	\N
8ec6cbc7-506d-4e5b-89c9-9e3a9c7d9420	Documents	Uploaded student certificates & files	ClipboardList	t	ACTIVE	0	2026-09-29 09:54:20.731	2026-11-10 10:12:04.716	\N
0b92e82b-fc9c-4b12-9aab-1c56e5c2ee56	Tasks & Calendar	Staff schedule, reminders & task tracking	Calendar	t	ACTIVE	0	2026-09-29 09:54:20.808	2026-11-10 10:12:04.728	\N
\.


--
-- Data for Name: user_activity_logs; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.user_activity_logs (id, user_id, action, details, ip_address, created_at) FROM stdin;
a58bd84e-fd76-43ae-881e-e43607a68fe5	02c46c53-7a1b-46a6-85b3-c2087d604108	LOGIN • User	User authenticated successfully into CRM portal | Device: Windows 11 • Edge 158.0.0.0 (1536×864)	103.148.39.227	2026-11-30 06:04:31.607
a6c6a14d-3ee5-4f29-bdcd-ebdb7047e407	02c46c53-7a1b-46a6-85b3-c2087d604108	CREATE • Lead	Created new student inquiry lead for eaf (LEAD-3293) | Device: Windows 11 • Edge 158.0.0.0 (1536×864)	103.148.39.227	2026-11-30 06:05:10.538
8c6465e8-9b41-4b7b-97a9-ab548f686338	ca1ae14b-3958-497f-aa67-3d0f342840db	LOGIN • User	User authenticated successfully into CRM portal | Device: Windows 11 • Chrome 158.0 (1920×1080)	103.148.39.226	2026-11-30 06:05:52.823
5d56c5e6-22f3-4adb-8090-35131ed780fa	02c46c53-7a1b-46a6-85b3-c2087d604108	CREATE • Lead	Created new student inquiry lead for jitin (LEAD-9773) ::: Course: MCA • Source: Campus Walk-in • Assigned to: vishnu p ::: Device: Windows 11 • Edge 158.0.0.0 (1536×864) ::: LocalId: live-1796023113631-41	103.148.39.227	2026-11-30 07:18:33.781
6e1d138a-705e-4953-8b04-0591d110220b	efe4641e-f0ad-438b-b0ff-44607b32bd58	LOGIN • User	User authenticated successfully into CRM portal ::: Active session established for vishnu@gmail.com (vishnu) ::: Device: Windows 11 • Chrome 158.0 (1536×864) ::: LocalId: live-1796023217118-465	103.148.39.227	2026-11-30 07:20:17.145
19a39b30-d76b-4cb3-b001-487bba27ee00	02c46c53-7a1b-46a6-85b3-c2087d604108	CREATE • Lead	Created new student inquiry lead for SHADOW (LEAD-5409) ::: Course: MCA • Source: Campus Walk-in • Assigned to: vishnu p ::: Device: Windows 11 • Edge 158.0.0.0 (1536×864) ::: LocalId: live-1796030127644-374	103.148.39.227	2026-11-30 09:15:27.693
d3bc7f2c-192b-4394-b1b9-05c4d3c2f39f	02c46c53-7a1b-46a6-85b3-c2087d604108	SCHEDULE • Counseling	Scheduled counseling meeting for SHADOW (MCA) ::: Counselor: Ram s • Mode: Online / Video Call • Date: 2026-11-30 at 03:00 PM • Meet Link: https://meet.google.com/cew-scii-adc ::: Device: Windows 11 • Edge 158.0.0.0 (1536×864) ::: LocalId: live-1796030286152-388	103.148.39.227	2026-11-30 09:18:06.275
54f095ab-a093-45c0-b4dd-4311a6934b7a	02c46c53-7a1b-46a6-85b3-c2087d604108	DISPATCH • WhatsApp	WhatsApp template 'counseling_meeting_invite' dispatched for SHADOW ::: Recipient: +918317332769 • Course: MCA • Meet Link: https://meet.google.com/cew-scii-adc ::: Device: Windows 11 • Edge 158.0.0.0 (1536×864) ::: LocalId: live-1796030286305-949	103.148.39.227	2026-11-30 09:18:06.467
8810c4af-ebbc-4b53-ae26-55524a921785	02c46c53-7a1b-46a6-85b3-c2087d604108	DISPATCH • WhatsApp	Automated WhatsApp invite template 'counseling_meeting_invite' dispatched to SHADOW ::: Recipient: +918317332769 • Course: MCA • Meet Link: https://meet.google.com/cew-scii-adc ::: Device: Windows 11 • Edge 158.0.0.0 (1536×864) ::: LocalId: live-1796032979473-688	103.148.39.227	2026-11-30 10:02:59.52
bba5dc95-8675-4e69-a36e-b932398c13ce	bdd45984-554c-417d-92db-c1914ecf1f71	LOGIN • User	User authenticated successfully into CRM portal ::: Active session established for admin@vg.com (PRADEEP) ::: Device: Windows 11 • Chrome 158.0 (1536×864) ::: LocalId: live-1796060373784-113	152.57.69.76	2026-11-30 17:39:33.813
6a5c434c-2d8e-4a72-8921-c1c82d32b202	02c46c53-7a1b-46a6-85b3-c2087d604108	LOGIN • User	User authenticated successfully into CRM portal ::: Active session established for prem@gmail.com (prem) ::: Device: Windows 11 • Edge 158.0.0.0 (1536×864) ::: LocalId: live-1796119731142-396	103.148.39.227	2026-12-01 10:08:51.17
dffdb5c5-dd0d-4037-a7b0-7bbbad1bc00d	ca1ae14b-3958-497f-aa67-3d0f342840db	LOGIN • User	User authenticated successfully into CRM portal ::: Active session established for ram@gmail.com (Ram) ::: Device: Windows 11 • Chrome 158.0 (1920×1080) ::: LocalId: live-1796149964920-237	103.148.39.227	2026-12-01 18:32:44.947
0bb811dc-3a91-4ecd-8262-9f8a7e50576d	ca1ae14b-3958-497f-aa67-3d0f342840db	DISPATCH • WhatsApp	Automated WhatsApp invite template 'counseling_meeting_invite' dispatched to Priya Kumar ::: Recipient: +919742012345 • Course: BCA • Meet Link: https://meet.google.com/iuz-irvz-dkz ::: Device: Windows 11 • Chrome 158.0 (1920×1080) ::: LocalId: live-1796149987205-298	103.148.39.227	2026-12-01 18:33:07.227
fb289f1b-8170-4ed2-944e-9bf5fa080ec9	bdd45984-554c-417d-92db-c1914ecf1f71	LOGIN • User	User authenticated successfully into CRM portal ::: Active session established for admin@vg.com (PRADEEP) ::: Device: Windows 11 • Chrome 158.0 (1536×864) ::: LocalId: live-1796187724230-371	103.148.39.227	2026-12-02 05:02:04.288
e9c53aae-d5f2-485a-87fb-5584c490ca30	bdd45984-554c-417d-92db-c1914ecf1f71	CREATE • Lead	Created new student inquiry lead for test (LEAD-6744) ::: Course: - • Source: - • Assigned to: Unassigned ::: Device: Windows 11 • Chrome 158.0 (1536×864) ::: LocalId: live-1796228395674-176	152.57.65.242	2026-12-02 16:19:55.723
29db66f2-4dd1-4476-8cc5-5acbfe335936	bdd45984-554c-417d-92db-c1914ecf1f71	UPDATE • Lead	Updated details for lead prem (LEAD-6744) ::: Course: - • Source: - • Assigned to: Unassigned ::: Device: Windows 11 • Chrome 158.0 (1536×864) ::: LocalId: live-1796228686340-309	152.57.65.242	2026-12-02 16:24:46.405
99580fcc-f9f2-4a7c-a18b-e165d70389a8	bdd45984-554c-417d-92db-c1914ecf1f71	LOGIN • User	User authenticated successfully into CRM portal ::: Active session established for admin@vg.com (PRADEEP) ::: Device: Windows 11 • Chrome 158.0 (1536×864) ::: LocalId: live-1796401752241-16	152.57.3.238	2026-12-04 16:29:12.287
01724c38-bd47-443a-b132-72e0f489e6ce	02c46c53-7a1b-46a6-85b3-c2087d604108	LOGIN • User	User authenticated successfully into CRM portal ::: Active session established for prem@gmail.com (prem) ::: Device: Windows 11 • Edge 158.0.0.0 (1536×864) ::: LocalId: live-1796405003683-249	152.57.46.178	2026-12-04 17:23:23.705
cce9aa60-befa-4407-b891-a1f1714a0165	bdd45984-554c-417d-92db-c1914ecf1f71	LOGIN • User	User authenticated successfully into CRM portal ::: Active session established for admin@vg.com (PRADEEP) ::: Device: Windows 11 • Chrome 158.0 (1536×864) ::: LocalId: live-1796492684255-890	152.57.140.181	2026-12-05 17:44:44.356
2725606b-27ea-4b50-851a-d14486d3b017	02c46c53-7a1b-46a6-85b3-c2087d604108	LOGIN • User	User authenticated successfully into CRM portal ::: Active session established for prem@gmail.com (prem) ::: Device: Windows 11 • Edge 158.0.0.0 (1536×864) ::: LocalId: live-1796492697015-529	152.57.140.181	2026-12-05 17:44:57.084
63862832-867e-480a-87d7-5b9d12f2af17	02c46c53-7a1b-46a6-85b3-c2087d604108	LOGIN • User	User authenticated successfully into CRM portal ::: Active session established for prem@gmail.com (prem) ::: Device: Windows 11 • Edge 158.0.0.0 (1536×864) ::: LocalId: live-1796579110479-907	157.50.105.202	2026-12-06 17:45:10.513
b179e7b9-fae3-42e9-896a-84bb29ff4189	bdd45984-554c-417d-92db-c1914ecf1f71	LOGIN • User	User authenticated successfully into CRM portal ::: Active session established for admin@vg.com (PRADEEP) ::: Device: Windows 11 • Chrome 158.0 (1536×864) ::: LocalId: live-1796963894099-415	223.181.117.104	2026-12-11 04:38:14.128
1173a164-ae14-4d93-b27e-4c9ecbb4c1c3	02c46c53-7a1b-46a6-85b3-c2087d604108	LOGIN • User	User authenticated successfully into CRM portal ::: Active session established for prem@gmail.com (prem) ::: Device: Windows 11 • Edge 158.0.0.0 (1536×864) ::: LocalId: live-1796963915907-30	223.181.117.104	2026-12-11 04:38:35.929
5c3d959d-2bf9-49ff-a9cd-3c6f56e1b0bb	02c46c53-7a1b-46a6-85b3-c2087d604108	UPDATE • Lead	Updated details for lead chethu  (LEAD-WA-1017) ::: Course: WhatsApp Inquiry • Source: WhatsApp Ad • Assigned to: Unassigned ::: Device: Windows 11 • Edge 159.0.0.0 (1536×864) ::: LocalId: live-1797006085218-663	223.181.117.104	2026-12-11 16:21:25.359
dfef0931-7371-4c8d-ab62-5ca5b886e3e2	02c46c53-7a1b-46a6-85b3-c2087d604108	UPDATE • Lead	Updated details for lead Venkat  (LEAD-WA-1021) ::: Course: WhatsApp Inquiry • Source: WhatsApp Ad • Assigned to: Unassigned ::: Device: Windows 11 • Edge 159.0.0.0 (1536×864) ::: LocalId: live-1797006102348-828	223.181.117.104	2026-12-11 16:21:42.387
815e5c68-e68f-4928-b2f0-df83c5968fb0	bdd45984-554c-417d-92db-c1914ecf1f71	UPDATE • Lead	Updated details for lead Vishnu (LEAD-WA-1018) ::: Course: Advanced Excel • Source: - • Assigned to: Ram s ::: Device: Windows 11 • Chrome 158.0 (1536×864) ::: LocalId: live-1797006549532-361	223.181.117.104	2026-12-11 16:29:09.556
e5d6b5de-ceb4-4030-a2e9-061c0f924f7e	02c46c53-7a1b-46a6-85b3-c2087d604108	LOGIN • User	User authenticated successfully into CRM portal ::: Active session established for prem@gmail.com (prem) ::: Device: Windows 11 • Edge 159.0.0.0 (1536×864) ::: LocalId: live-1797183396687-388	152.57.59.42	2026-12-13 17:36:36.744
3432a3ce-c814-487c-942f-c69ee0559561	bdd45984-554c-417d-92db-c1914ecf1f71	LOGIN • User	User authenticated successfully into CRM portal ::: Active session established for admin@vg.com (PRADEEP) ::: Device: Windows 11 • Chrome 158.0 (1536×864) ::: LocalId: live-1797183595471-980	152.57.59.42	2026-12-13 17:39:55.518
dfca61cf-b8bc-40ed-8e59-6b80a52f8a05	02c46c53-7a1b-46a6-85b3-c2087d604108	LOGIN • User	User authenticated successfully into CRM portal ::: Active session established for prem@gmail.com (prem) ::: Device: Windows 11 • Edge 159.0.0.0 (1536×864) ::: LocalId: live-1797235209606-610	103.148.39.225	2026-12-14 08:00:09.651
2c87ff58-efdb-4fe1-a5bc-f6a7275ec036	02c46c53-7a1b-46a6-85b3-c2087d604108	LOGIN • User	User authenticated successfully into CRM portal ::: Active session established for prem@gmail.com (prem) ::: Device: Windows 11 • Edge 159.0.0.0 (1536×864) ::: LocalId: live-1797246749010-569	103.148.39.226	2026-12-14 11:12:29.036
9e9ee1fd-71b6-4a86-ab23-2cc3eb3db900	02c46c53-7a1b-46a6-85b3-c2087d604108	LOGIN • User	User authenticated successfully into CRM portal ::: Active session established for prem@gmail.com (prem) ::: Device: Windows 11 • Edge 159.0.0.0 (1536×864) ::: LocalId: live-1797246830575-695	103.148.39.226	2026-12-14 11:13:50.628
03b0dc34-8f23-4422-91b4-c12fc5bad20c	02c46c53-7a1b-46a6-85b3-c2087d604108	LOGIN • User	User authenticated successfully into CRM portal ::: Active session established for prem@gmail.com (prem) ::: Device: Windows 11 • Edge 159.0.0.0 (1536×864) ::: LocalId: live-1797248359770-987	103.148.39.226	2026-12-14 11:39:19.792
d98ce4e2-0558-435b-b827-580a443a85f2	02c46c53-7a1b-46a6-85b3-c2087d604108	LOGIN • User	User authenticated successfully into CRM portal ::: Active session established for prem@gmail.com (prem) ::: Device: Windows 11 • Edge 159.0.0.0 (1536×864) ::: LocalId: live-1797251519615-424	103.148.39.225	2026-12-14 12:31:59.637
e3ade238-35b4-4f8f-9504-7f4022743a6f	ca1ae14b-3958-497f-aa67-3d0f342840db	LOGIN • User	User authenticated successfully into CRM portal ::: Active session established for ram@gmail.com (Ram) ::: Device: Windows 11 • Chrome 159.0 (1680×1050) ::: LocalId: live-1797264237265-488	103.148.39.227	2026-12-14 16:03:57.33
086dde88-eb8d-4668-9dca-37aa22daf388	bdd45984-554c-417d-92db-c1914ecf1f71	LOGIN • User	User authenticated successfully into CRM portal ::: Active session established for admin@vg.com (PRADEEP) ::: Device: Windows 11 • Chrome 158.0 (1536×864) ::: LocalId: live-1797312574032-666	103.148.39.225	2026-12-15 05:29:34.084
a1f386dc-217c-4fb1-b0c5-ab7b14f22ad7	efe4641e-f0ad-438b-b0ff-44607b32bd58	LOGIN • User	User authenticated successfully into CRM portal ::: Active session established for vishnu@gmail.com (vishnu) ::: Device: Windows 11 • Edge 159.0.0.0 (1536×864) ::: LocalId: live-1797332129964-172	103.148.39.226	2026-12-15 10:55:29.992
64c7c18a-341f-4c26-8130-eafbdcd82f3e	bdd45984-554c-417d-92db-c1914ecf1f71	LOGIN • User	User authenticated successfully into CRM portal ::: Active session established for admin@vg.com (PRADEEP) ::: Device: Windows 11 • Chrome 158.0 (1536×864) ::: LocalId: live-1797332267888-112	103.148.39.225	2026-12-15 10:57:47.919
4c6d2281-4568-4bb5-ab7d-c4b3310b4ba0	e256c24d-d72a-4416-a169-bc5861dfc89e	LOGIN • User	User authenticated successfully into CRM portal ::: Active session established for vv3225696@gmail.com (Chethan) ::: Device: Windows 11 • Edge 159.0.0.0 (1536×864) ::: LocalId: live-1797332326477-443	103.148.39.226	2026-12-15 10:58:46.502
d7b84f6b-0449-49b3-9e8e-f3d0980a7a96	02c46c53-7a1b-46a6-85b3-c2087d604108	LOGIN • User	User authenticated successfully into CRM portal ::: Active session established for prem@gmail.com (prem) ::: Device: Windows 11 • Edge 159.0.0.0 (1536×864) ::: LocalId: live-1797334961491-633	103.148.39.226	2026-12-15 11:42:41.515
\.


--
-- Data for Name: user_dashboard_preferences; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.user_dashboard_preferences (id, user_id, layout, default_date_range, created_at, updated_at) FROM stdin;
f988c48b-595c-4196-b115-bd5f5e225ec1	e15283fa-a7d2-41ce-b6ad-65022ed16aa8	[]	this_month	2026-11-11 08:13:59.721	2026-11-11 09:26:21.386
f3b49e38-21a8-42b8-a61f-7f122e5b4073	efe4641e-f0ad-438b-b0ff-44607b32bd58	[]	this_month	2026-11-12 05:11:38.456	2026-11-12 05:11:38.456
0f8da666-6ad6-4435-82ca-0a838cf579d5	ca1ae14b-3958-497f-aa67-3d0f342840db	[{"size": "small", "order": 1, "visible": true, "widgetKey": "followups.today"}, {"size": "small", "order": 2, "visible": true, "widgetKey": "followups.pending"}, {"size": "small", "order": 3, "visible": true, "widgetKey": "followups.overdue"}, {"size": "small", "order": 4, "visible": true, "widgetKey": "followups.completed"}, {"size": "small", "order": 5, "visible": true, "widgetKey": "counseling.today"}, {"size": "small", "order": 6, "visible": false, "widgetKey": "counseling.upcoming"}, {"size": "small", "order": 7, "visible": false, "widgetKey": "counseling.pending"}, {"size": "small", "order": 8, "visible": true, "widgetKey": "counseling.completed"}, {"size": "small", "order": 9, "visible": true, "widgetKey": "whatsapp.messages_sent"}, {"size": "small", "order": 10, "visible": true, "widgetKey": "whatsapp.messages_received"}, {"size": "small", "order": 11, "visible": true, "widgetKey": "whatsapp.pending_conversations"}, {"size": "small", "order": 12, "visible": true, "widgetKey": "whatsapp.failed_messages"}, {"size": "medium", "order": 13, "visible": true, "widgetKey": "followups.completion_trend"}, {"size": "medium", "order": 14, "visible": true, "widgetKey": "counseling.performance"}, {"size": "medium", "order": 15, "visible": true, "widgetKey": "whatsapp.message_stats"}, {"size": "medium", "order": 16, "visible": true, "widgetKey": "dashboard.recent_activities"}, {"size": "medium", "order": 17, "visible": true, "widgetKey": "dashboard.pending_tasks"}]	this_month	2026-11-28 11:29:55.385	2026-11-28 11:42:43.743
\.


--
-- Data for Name: user_documents; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.user_documents (id, user_id, title, size, file_type, file_url, uploaded_at) FROM stdin;
d653734f-e06e-4635-8e88-bf61e7ef763f	bdd45984-554c-417d-92db-c1914ecf1f71	Identity Proof (Aadhaar/PAN)	1.4 MB	PDF	/documents/aadhaar_pan.pdf	2026-09-29 18:05:29.801
226ed1f0-37e7-4cd2-abfb-5ffd9de53a6e	bdd45984-554c-417d-92db-c1914ecf1f71	Employment Contract / Offer Letter	2.8 MB	PDF	/documents/offer_letter.pdf	2026-09-19 18:05:29.801
5d7d2069-5b82-4d78-987d-f46aaad607e2	bdd45984-554c-417d-92db-c1914ecf1f71	Academic Credentials Bundle	8.5 MB	ZIP	/documents/credentials.zip	2026-09-14 18:05:29.801
994f0556-503a-45fb-8f0b-341c950980f6	bdd45984-554c-417d-92db-c1914ecf1f71	Experience / Relieving Certificate	900 KB	PDF	/documents/relieving_cert.pdf	2026-08-30 18:05:29.801
ef801181-9a10-48a3-b3ed-e25b350ed223	e256c24d-d72a-4416-a169-bc5861dfc89e	Identity Proof (Aadhaar/PAN)	1.4 MB	PDF	/documents/aadhaar_pan.pdf	2026-09-30 06:21:36.851
ef901257-1e3c-4401-a5b6-7559d8982a0e	e256c24d-d72a-4416-a169-bc5861dfc89e	Employment Contract / Offer Letter	2.8 MB	PDF	/documents/offer_letter.pdf	2026-09-20 06:21:36.852
fd035db0-2760-4fbb-929f-1c98d92a8abb	e256c24d-d72a-4416-a169-bc5861dfc89e	Academic Credentials Bundle	8.5 MB	ZIP	/documents/credentials.zip	2026-09-15 06:21:36.852
fb7d5a86-5b38-4f1b-bace-4c484ddf84a6	e256c24d-d72a-4416-a169-bc5861dfc89e	Experience / Relieving Certificate	900 KB	PDF	/documents/relieving_cert.pdf	2026-08-31 06:21:36.852
a57a1ee9-6e2b-4c98-a37a-1fac98888ce0	e15283fa-a7d2-41ce-b6ad-65022ed16aa8	Identity Proof (Aadhaar/PAN)	1.4 MB	PDF	/documents/aadhaar_pan.pdf	2026-10-21 11:58:14.397
2c439407-6b57-4066-9a57-97a7ae7ebe59	e15283fa-a7d2-41ce-b6ad-65022ed16aa8	Employment Contract / Offer Letter	2.8 MB	PDF	/documents/offer_letter.pdf	2026-10-11 11:58:14.397
649c722f-df8c-418f-b401-e796a1ec2d81	e15283fa-a7d2-41ce-b6ad-65022ed16aa8	Academic Credentials Bundle	8.5 MB	ZIP	/documents/credentials.zip	2026-10-06 11:58:14.397
81f69c63-fe26-4c39-84bb-9dae2c2e51f6	e15283fa-a7d2-41ce-b6ad-65022ed16aa8	Experience / Relieving Certificate	900 KB	PDF	/documents/relieving_cert.pdf	2026-09-21 11:58:14.397
b95525ca-15c7-4a03-a016-d3d7f9197c70	3cd7c9a1-4640-4189-8087-2cdc08e1bc42	Identity Proof (Aadhaar/PAN)	1.4 MB	PDF	/documents/aadhaar_pan.pdf	2026-11-25 10:14:40.386
8ecc730e-2090-4f4e-ab47-ca346b7cc623	3cd7c9a1-4640-4189-8087-2cdc08e1bc42	Employment Contract / Offer Letter	2.8 MB	PDF	/documents/offer_letter.pdf	2026-11-15 10:14:40.386
c820bc3d-3be4-41b8-90e1-0b0fb133cd0e	3cd7c9a1-4640-4189-8087-2cdc08e1bc42	Academic Credentials Bundle	8.5 MB	ZIP	/documents/credentials.zip	2026-11-10 10:14:40.386
39b094a1-610a-41d1-b550-c073c69592bf	3cd7c9a1-4640-4189-8087-2cdc08e1bc42	Experience / Relieving Certificate	900 KB	PDF	/documents/relieving_cert.pdf	2026-10-26 10:14:40.386
b01980ef-387f-41ca-ac7f-73e32c4d6eb1	02c46c53-7a1b-46a6-85b3-c2087d604108	Identity Proof (Aadhaar/PAN)	1.4 MB	PDF	/documents/aadhaar_pan.pdf	2026-11-28 18:10:09.311
732eaa38-8d11-4882-8efe-ef13b61ed995	02c46c53-7a1b-46a6-85b3-c2087d604108	Employment Contract / Offer Letter	2.8 MB	PDF	/documents/offer_letter.pdf	2026-11-18 18:10:09.311
821750c9-bb5c-44be-a2dd-d6b9a33a1315	02c46c53-7a1b-46a6-85b3-c2087d604108	Academic Credentials Bundle	8.5 MB	ZIP	/documents/credentials.zip	2026-11-13 18:10:09.311
f8db1766-d7b3-4d0d-95e6-2f79127a80b5	02c46c53-7a1b-46a6-85b3-c2087d604108	Experience / Relieving Certificate	900 KB	PDF	/documents/relieving_cert.pdf	2026-10-29 18:10:09.311
684c77c7-c4ff-45b5-9fbc-72d445926a5a	efe4641e-f0ad-438b-b0ff-44607b32bd58	Identity Proof (Aadhaar/PAN)	1.4 MB	PDF	/documents/aadhaar_pan.pdf	2026-12-15 10:02:29.13
b8bcdf43-1095-4006-97a2-f587665a090a	efe4641e-f0ad-438b-b0ff-44607b32bd58	Employment Contract / Offer Letter	2.8 MB	PDF	/documents/offer_letter.pdf	2026-12-05 10:02:29.13
92d99031-f4aa-4b7b-a1e8-3e2ea1d76e6c	efe4641e-f0ad-438b-b0ff-44607b32bd58	Academic Credentials Bundle	8.5 MB	ZIP	/documents/credentials.zip	2026-11-30 10:02:29.13
727a8d53-827f-4231-b5ae-5a87d2734968	efe4641e-f0ad-438b-b0ff-44607b32bd58	Experience / Relieving Certificate	900 KB	PDF	/documents/relieving_cert.pdf	2026-11-15 10:02:29.13
\.


--
-- Data for Name: user_sessions; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.user_sessions (id, user_id, device, ip_address, location, login_time, is_current) FROM stdin;
a743ceae-985e-46f5-a824-a189070f8f05	bdd45984-554c-417d-92db-c1914ecf1f71	Chrome on Windows 11	182.72.194.10	Bangalore, India	2026-09-29 18:05:29.793	t
54a9935c-09b8-4585-9825-1e1872c6afab	bdd45984-554c-417d-92db-c1914ecf1f71	Safari on iPhone 15 Pro	49.207.218.44	Bangalore, India	2026-09-27 18:05:29.793	f
b5c80667-9306-45b0-9c8d-2ad7670591c1	bdd45984-554c-417d-92db-c1914ecf1f71	Firefox on macOS Sonoma	182.72.194.10	Bangalore, India	2026-09-24 18:05:29.793	f
9234f9b9-4225-4d11-ae5c-4d4906e05edf	e256c24d-d72a-4416-a169-bc5861dfc89e	Chrome on Windows 11	182.72.194.10	Bangalore, India	2026-09-30 06:21:36.842	t
bfced315-7e96-42cc-a74f-f3bb86c31541	e256c24d-d72a-4416-a169-bc5861dfc89e	Safari on iPhone 15 Pro	49.207.218.44	Bangalore, India	2026-09-28 06:21:36.842	f
19fb35cf-2445-4c3f-b840-c1525584d496	e256c24d-d72a-4416-a169-bc5861dfc89e	Firefox on macOS Sonoma	182.72.194.10	Bangalore, India	2026-09-25 06:21:36.842	f
34a2d83b-f980-443a-8e97-e81f99176815	e15283fa-a7d2-41ce-b6ad-65022ed16aa8	Chrome on Windows 11	182.72.194.10	Bangalore, India	2026-10-21 11:58:14.384	t
d661a83d-4669-4880-a754-70011a9fd985	e15283fa-a7d2-41ce-b6ad-65022ed16aa8	Safari on iPhone 15 Pro	49.207.218.44	Bangalore, India	2026-10-19 11:58:14.384	f
c4d4e310-e3ba-4cc1-ba6e-5e2bf46b77da	e15283fa-a7d2-41ce-b6ad-65022ed16aa8	Firefox on macOS Sonoma	182.72.194.10	Bangalore, India	2026-10-16 11:58:14.384	f
e15c05e3-82a8-4ae8-a746-69423837feee	3cd7c9a1-4640-4189-8087-2cdc08e1bc42	Chrome on Windows 11	182.72.194.10	Bangalore, India	2026-11-25 10:14:40.384	t
55478db1-9603-4195-b490-83123570e84f	3cd7c9a1-4640-4189-8087-2cdc08e1bc42	Safari on iPhone 15 Pro	49.207.218.44	Bangalore, India	2026-11-23 10:14:40.384	f
e81495b2-c11e-4aa1-89c0-82cbfb857181	3cd7c9a1-4640-4189-8087-2cdc08e1bc42	Firefox on macOS Sonoma	182.72.194.10	Bangalore, India	2026-11-20 10:14:40.386	f
5d79e699-231a-4a84-876d-03751616c519	02c46c53-7a1b-46a6-85b3-c2087d604108	Chrome on Windows 11	182.72.194.10	Bangalore, India	2026-11-28 18:10:09.305	t
b32214de-abf6-45b9-be33-61a2bd8b67b5	02c46c53-7a1b-46a6-85b3-c2087d604108	Safari on iPhone 15 Pro	49.207.218.44	Bangalore, India	2026-11-26 18:10:09.305	f
c12b77ae-1224-40fe-9de1-a159decf5be9	02c46c53-7a1b-46a6-85b3-c2087d604108	Firefox on macOS Sonoma	182.72.194.10	Bangalore, India	2026-11-23 18:10:09.305	f
abc3abe8-fe4c-43f9-abc5-8dc3968523e5	efe4641e-f0ad-438b-b0ff-44607b32bd58	Chrome on Windows 11	182.72.194.10	Bangalore, India	2026-12-15 10:02:29.204	t
cd61687a-13bf-4366-b921-23bd8ea8356f	efe4641e-f0ad-438b-b0ff-44607b32bd58	Safari on iPhone 15 Pro	49.207.218.44	Bangalore, India	2026-12-13 10:02:29.204	f
b9e4e85e-695d-45c6-961e-f5195ed91a54	efe4641e-f0ad-438b-b0ff-44607b32bd58	Firefox on macOS Sonoma	182.72.194.10	Bangalore, India	2026-12-10 10:02:29.204	f
\.


--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.users (id, organization_id, branch_id, employee_code, first_name, last_name, mobile, email, password_hash, designation, joining_date, profile_photo, last_login, status, created_at, updated_at, deleted_at, custom_permissions, permission_template_id, institution_name) FROM stdin;
bdd45984-554c-417d-92db-c1914ecf1f71	5be7f91b-bed9-41e4-8fac-2c1cbf81d1b3	\N	EMP-VG1-001	PRADEEP	Admin	9876543210	admin@vg.com	$argon2id$v=19$m=65536,p=4,t=3$M1dDsL1LkjdUedppCI3Zcg$yRvBAH7hlcrBmnLqzSNhvUmKFKNHBnlv+H2Z8KX8M1w	Super Admin	\N	\N	2026-12-15 10:57:47.86	ACTIVE	2026-09-29 18:04:10.52	2026-12-15 10:57:47.861	\N	\N	751889da-a924-42c4-a678-4225fc8b4664	VIDYAVAHINI 
02c46c53-7a1b-46a6-85b3-c2087d604108	5be7f91b-bed9-41e4-8fac-2c1cbf81d1b3	7f258702-b58d-4e7c-b08f-710c359250aa	EMP0026	prem	 	7026496890	prem@gmail.com	$argon2id$v=19$m=65536,p=4,t=3$Lxo/dIn2v+GH/fzoksuRMw$Qo9K6XIXvk6TJawlu68R1me/a+B0JFHeEzRk3lBEZug	Branch Admin	2026-09-30 00:00:00	\N	2026-12-15 11:42:41.465	ACTIVE	2026-09-30 07:57:05.208	2026-12-15 11:42:41.467	\N	[{"module": "Dashboard", "subText": "Dashboard access and overview permissions", "permissions": {"view": true, "export": true}, "allowedActions": ["view", "export"]}, {"module": "WhatsApp", "subText": "Official WhatsApp messaging, templates & contacts management", "permissions": {"edit": true, "view": true, "assign": true, "create": true, "delete": true, "export": true}, "allowedActions": ["view", "create", "edit", "delete", "assign", "export"]}, {"module": "User Management", "subText": "Staff accounts, password resets & access rights control", "permissions": {"edit": true, "view": true, "assign": true, "create": true, "delete": true, "approve": true}, "allowedActions": ["view", "create", "edit", "delete", "assign", "approve"]}, {"module": "Lead Management", "subText": "Lead capture, assignment, timeline tracking & bulk entry", "permissions": {"edit": true, "view": true, "assign": true, "create": true, "delete": true, "export": true}, "allowedActions": ["view", "create", "edit", "delete", "assign", "export"]}, {"module": "Admissions", "subText": "Student application, approvals and enrollment portal", "permissions": {"edit": true, "view": true, "print": true, "create": true, "delete": true, "export": true, "approve": true}, "allowedActions": ["view", "create", "edit", "delete", "approve", "export", "print"]}, {"module": "Students", "subText": "Enrolled student directory, ID cards and history", "permissions": {"edit": true, "view": true, "print": true, "create": true, "delete": true, "export": true}, "allowedActions": ["view", "create", "edit", "delete", "export", "print"]}, {"module": "Finance", "subText": "Fee payments, ledger & transaction records", "permissions": {"edit": true, "view": true, "print": true, "create": true, "export": true, "approve": true}, "allowedActions": ["view", "create", "edit", "approve", "export", "print"]}, {"module": "Reports & Analytics", "subText": "Performance analytics, exports and PDF summary reports", "permissions": {"view": true, "print": true, "export": true}, "allowedActions": ["view", "export", "print"]}, {"module": "Masters", "subText": "Courses, batches, fee structures, lead sources & org setup", "permissions": {"edit": true, "view": true, "create": true, "delete": true, "export": true, "approve": true}, "allowedActions": ["view", "create", "edit", "delete", "approve", "export"]}, {"module": "Follow-ups", "subText": "Follow-up management and log tracking", "permissions": {"edit": true, "view": true, "create": true, "delete": true}, "allowedActions": ["view", "create", "edit", "delete"]}, {"module": "Counseling", "subText": "Counseling & sessions schedule controls", "permissions": {"edit": true, "view": true, "assign": true, "create": true}, "allowedActions": ["view", "create", "edit", "assign"]}, {"module": "Documents", "subText": "Uploaded student certificates & files", "permissions": {"view": true, "create": true, "delete": true, "export": true}, "allowedActions": ["view", "create", "delete", "export"]}, {"module": "Communication", "subText": "SMS, Email & WhatsApp messaging logs", "permissions": {"view": true, "assign": true, "create": true, "export": true}, "allowedActions": ["view", "create", "assign", "export"]}, {"module": "Tasks & Calendar", "subText": "Staff schedule, reminders & task tracking", "permissions": {"edit": true, "view": true, "assign": true, "create": true, "delete": true}, "allowedActions": ["view", "create", "edit", "delete", "assign"]}, {"module": "Meetings", "subText": "Campus visits and demo schedules", "permissions": {"edit": true, "view": true, "create": true, "delete": true}, "allowedActions": ["view", "create", "edit", "delete"]}, {"module": "Roles & Permissions", "subText": "Permission template matrix & access configuration", "permissions": {"edit": true, "view": true, "assign": true, "create": true, "delete": true, "approve": true}, "allowedActions": ["view", "create", "edit", "delete", "assign", "approve"]}, {"module": "Branch Settings", "subText": "Branch profile & system configuration parameters", "permissions": {"edit": true, "view": true}, "allowedActions": ["view", "edit"]}]	751889da-a924-42c4-a678-4225fc8b4664	\N
3cd7c9a1-4640-4189-8087-2cdc08e1bc42	5be7f91b-bed9-41e4-8fac-2c1cbf81d1b3	\N	CRAFZIO-001	Crafzio	Owner	+919999999999	admin@crafzio.com	$argon2id$v=19$m=65536,p=4,t=3$LceiTjMs18Z/hFtzaHczOw$tuSOXKd1OuGSm7n5TrN61h3SLGKg5PL9v44f7htoFRA	crafzio_admin	\N	\N	2026-11-29 17:49:23.216	ACTIVE	2026-11-22 11:14:28.815	2026-11-29 17:49:23.218	\N	\N	\N	Crafzio SaaS Platform
e15283fa-a7d2-41ce-b6ad-65022ed16aa8	5be7f91b-bed9-41e4-8fac-2c1cbf81d1b3	7f258702-b58d-4e7c-b08f-710c359250aa	EMP0058	arun	naik	9856524712	arun@gmail.com	$argon2id$v=19$m=65536,p=4,t=3$9trRnEVkmcO4Wbrm2+VhPg$TcbtULp43ZcVT/SuHCzpDjIgVJ0B+uQkjbEgUKxNc3c	Telecaller	2026-11-10 00:00:00	\N	2026-11-22 11:23:45.855	ACTIVE	2026-10-01 09:53:25.985	2026-11-22 11:23:45.856	\N	\N	3dbca653-f00e-48a5-a75e-23eac93d142e	\N
e256c24d-d72a-4416-a169-bc5861dfc89e	5be7f91b-bed9-41e4-8fac-2c1cbf81d1b3	7f97645c-3139-4f3d-b213-f7d2c4305305	EMP0054	Chethan	S	7026496890	vv3225696@gmail.com	$argon2id$v=19$m=65536,p=4,t=3$nYqZRHQBRJykGxZ0fACVcw$yxoL5a5YHz37OInmrydk9SCWv/OEszLPMiId7Wq3+tw	Branch Admin	2026-09-30 00:00:00	\N	2026-12-15 10:58:46.451	ACTIVE	2026-09-30 06:21:34.299	2026-12-15 10:58:46.453	\N	[{"module": "Dashboard", "subText": "Dashboard access and overview permissions", "permissions": {"view": true, "export": true}, "allowedActions": ["view", "export"]}, {"module": "WhatsApp", "subText": "Official WhatsApp messaging, templates & contacts management", "permissions": {"edit": true, "view": true, "assign": true, "create": true, "delete": true, "export": true}, "allowedActions": ["view", "create", "edit", "delete", "assign", "export"]}, {"module": "User Management", "subText": "Staff accounts, password resets & access rights control", "permissions": {"edit": true, "view": true, "assign": true, "create": true, "delete": true, "approve": true}, "allowedActions": ["view", "create", "edit", "delete", "assign", "approve"]}, {"module": "Lead Management", "subText": "Lead capture, assignment, timeline tracking & bulk entry", "permissions": {"edit": true, "view": true, "assign": true, "create": true, "delete": true, "export": true}, "allowedActions": ["view", "create", "edit", "delete", "assign", "export"]}, {"module": "Admissions", "subText": "Student application, approvals and enrollment portal", "permissions": {"edit": true, "view": true, "print": true, "create": true, "delete": true, "export": true, "approve": true}, "allowedActions": ["view", "create", "edit", "delete", "approve", "export", "print"]}, {"module": "Students", "subText": "Enrolled student directory, ID cards and history", "permissions": {"edit": true, "view": true, "print": true, "create": true, "delete": true, "export": true}, "allowedActions": ["view", "create", "edit", "delete", "export", "print"]}, {"module": "Finance", "subText": "Fee payments, ledger & transaction records", "permissions": {"edit": true, "view": true, "print": true, "create": true, "export": true, "approve": true}, "allowedActions": ["view", "create", "edit", "approve", "export", "print"]}, {"module": "Reports & Analytics", "subText": "Performance analytics, exports and PDF summary reports", "permissions": {"view": true, "print": true, "export": true}, "allowedActions": ["view", "export", "print"]}, {"module": "Masters", "subText": "Courses, batches, fee structures, lead sources & org setup", "permissions": {"edit": true, "view": true, "create": true, "delete": true, "export": true, "approve": true}, "allowedActions": ["view", "create", "edit", "delete", "approve", "export"]}, {"module": "Follow-ups", "subText": "Follow-up management and log tracking", "permissions": {"edit": true, "view": true, "create": true, "delete": true}, "allowedActions": ["view", "create", "edit", "delete"]}, {"module": "Counseling", "subText": "Counseling & sessions schedule controls", "permissions": {"edit": true, "view": true, "assign": true, "create": true}, "allowedActions": ["view", "create", "edit", "assign"]}, {"module": "Documents", "subText": "Uploaded student certificates & files", "permissions": {"view": true, "create": true, "delete": true, "export": true}, "allowedActions": ["view", "create", "delete", "export"]}, {"module": "Communication", "subText": "SMS, Email & WhatsApp messaging logs", "permissions": {"view": true, "assign": true, "create": true, "export": true}, "allowedActions": ["view", "create", "assign", "export"]}, {"module": "Tasks & Calendar", "subText": "Staff schedule, reminders & task tracking", "permissions": {"edit": true, "view": true, "assign": true, "create": true, "delete": true}, "allowedActions": ["view", "create", "edit", "delete", "assign"]}, {"module": "Meetings", "subText": "Campus visits and demo schedules", "permissions": {"edit": true, "view": true, "create": true, "delete": true}, "allowedActions": ["view", "create", "edit", "delete"]}, {"module": "Roles & Permissions", "subText": "Permission template matrix & access configuration", "permissions": {"edit": true, "view": true, "assign": true, "create": true, "delete": true, "approve": true}, "allowedActions": ["view", "create", "edit", "delete", "assign", "approve"]}, {"module": "Branch Settings", "subText": "Branch profile & system configuration parameters", "permissions": {"edit": true, "view": true}, "allowedActions": ["view", "edit"]}]	751889da-a924-42c4-a678-4225fc8b4664	\N
ca1ae14b-3958-497f-aa67-3d0f342840db	5be7f91b-bed9-41e4-8fac-2c1cbf81d1b3	7f258702-b58d-4e7c-b08f-710c359250aa	EMP0027	Ram	s	9148075100	ram@gmail.com	$argon2id$v=19$m=65536,p=4,t=3$QiNpix+S+TzQJYYL04OPug$l/Bj2kv/bEEbvo/oXyxTEIUbs+VAMp4GCRTKIyRmW8A	Counselor	2026-10-07 00:00:00	\N	2026-12-14 16:03:57.167	ACTIVE	2026-10-07 08:04:13.078	2026-12-14 16:03:57.17	\N	[{"module": "Admissions", "subText": "Student application, approvals and enrollment portal", "permissions": {"edit": false, "view": false, "print": false, "create": false, "delete": false, "export": false, "approve": false}, "allowedActions": ["view", "create", "edit", "delete", "approve", "export", "print"], "actionPermissions": {"admissions.edit": false, "admissions.view": false, "admissions.cancel": false, "admissions.create": false, "admissions.delete": false, "admissions.export": false, "admissions.approve": false, "admissions.print_form": false, "admissions.generate_number": false}}, {"module": "Branch Settings", "subText": "Branch profile & system configuration parameters", "permissions": {"edit": false, "view": false}, "allowedActions": ["view", "edit"], "actionPermissions": {"settings.edit": false, "settings.view": false}}, {"module": "Branches", "subText": "Organization campus branches directory and setup", "permissions": {"edit": false, "view": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "export"], "actionPermissions": {"branches.edit": false, "branches.view": false, "branches.create": false, "branches.delete": false, "branches.export": false}}, {"module": "Communication", "subText": "SMS, Email & WhatsApp messaging logs", "permissions": {"view": false, "assign": false, "create": false, "export": false}, "allowedActions": ["view", "create", "assign", "export"], "actionPermissions": {"communication.view": false, "communication.assign": false, "communication.create": false, "communication.export": false}}, {"module": "Counseling", "subText": "Counseling & sessions schedule controls", "permissions": {"edit": true, "view": true, "assign": false, "create": true, "delete": false, "approve": false}, "allowedActions": ["view", "create", "edit", "delete", "assign", "approve"], "actionPermissions": {"counseling.edit": true, "counseling.view": true, "counseling.assign": false, "counseling.create": true, "counseling.delete": false, "counseling.approve": false}}, {"module": "Dashboard", "subText": "Dashboard access and overview permissions", "permissions": {"view": true, "export": false}, "allowedActions": ["view", "export"], "actionPermissions": {"dashboard.view": true, "dashboard.export": false}}, {"module": "Documents", "subText": "Uploaded student certificates & files", "permissions": {"edit": false, "view": false, "create": false, "delete": false, "export": false, "approve": false}, "allowedActions": ["view", "create", "edit", "delete", "approve", "export"], "actionPermissions": {"documents.edit": false, "documents.view": false, "documents.create": false, "documents.delete": false, "documents.export": false, "documents.reject": false, "documents.verify": false, "documents.download": false}}, {"module": "Finance", "subText": "Fee payments, ledger & transaction records", "permissions": {"edit": false, "view": false, "print": false, "create": false, "delete": false, "export": false, "approve": false}, "allowedActions": ["view", "create", "edit", "delete", "approve", "export", "print"], "actionPermissions": {"finance.view": false, "finance.delete": false, "finance.refund": false, "finance.collect_fee": false, "finance.edit_payment": false, "finance.print_receipt": false, "finance.export_reports": false}}, {"module": "Follow-ups", "subText": "Follow-up management and log tracking", "permissions": {"edit": true, "view": true, "create": true, "delete": false}, "allowedActions": ["view", "create", "edit", "delete"], "actionPermissions": {"followups.edit": true, "followups.view": true, "followups.create": true, "followups.delete": false}}, {"module": "Integrations", "subText": "API keys, webhooks and lead source integrations", "permissions": {"edit": false, "view": false}, "allowedActions": ["view", "edit"], "actionPermissions": {"integrations.view": false, "integrations.manage": false}}, {"module": "Lead Management", "subText": "Lead capture, assignment, timeline tracking & bulk entry", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "assign", "export"], "actionPermissions": {"leads.edit": false, "leads.view": false, "leads.assign": false, "leads.create": false, "leads.delete": false, "leads.export": false, "leads.import": false, "leads.bulk_add": false, "leads.transfer": false, "leads.add_single": false, "leads.view_timeline": false, "leads.merge_duplicates": false}}, {"module": "Masters", "subText": "Courses, batches, fee structures, lead sources & org setup", "permissions": {"edit": false, "view": false, "create": false, "delete": false, "export": false, "approve": false}, "allowedActions": ["view", "create", "edit", "delete", "approve", "export"], "actionPermissions": {"masters.edit": false, "masters.view": false, "masters.create": false, "masters.delete": false, "masters.activate": false, "masters.deactivate": false}}, {"module": "Meetings", "subText": "Campus visits and demo schedules", "permissions": {"edit": false, "view": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete"], "actionPermissions": {"meetings.edit": false, "meetings.view": false, "meetings.create": false, "meetings.delete": false}}, {"module": "Reports & Analytics", "subText": "Performance analytics, exports and PDF summary reports", "permissions": {"view": false, "print": false, "export": false}, "allowedActions": ["view", "export", "print"], "actionPermissions": {"reports.view": false, "reports.export_pdf": false, "reports.export_excel": false, "reports.print_reports": false}}, {"module": "Roles & Permissions", "subText": "Permission template matrix & access configuration", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false, "approve": false}, "allowedActions": ["view", "create", "edit", "delete", "assign", "approve"], "actionPermissions": {"roles.edit": false, "roles.view": false, "roles.create": false, "roles.delete": false, "roles.approve": false}}, {"module": "Students", "subText": "Enrolled student directory, ID cards and history", "permissions": {"edit": false, "view": false, "print": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "export", "print"], "actionPermissions": {"students.edit": false, "students.view": false, "students.create": false, "students.delete": false, "students.export": false, "students.view_history": false, "students.print_id_card": false}}, {"module": "Tasks & Calendar", "subText": "Staff schedule, reminders & task tracking", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete", "assign"], "actionPermissions": {"tasks.edit": false, "tasks.view": false, "tasks.create": false, "tasks.delete": false}}, {"module": "User Management", "subText": "Staff accounts, password resets & access rights control", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false, "export": false, "approve": false}, "allowedActions": ["view", "create", "edit", "delete", "assign", "approve", "export"], "actionPermissions": {"users.edit": false, "users.view": false, "users.assign": false, "users.create": false, "users.delete": false, "users.export": false, "users.activate": false, "users.deactivate": false, "users.reset_password": false}}, {"module": "WhatsApp", "subText": "Official WhatsApp messaging, templates & contacts management", "permissions": {"edit": true, "view": true, "assign": true, "create": true, "delete": true, "export": true}, "allowedActions": ["view", "create", "edit", "delete", "assign", "export"], "actionPermissions": {"whatsapp.view": true, "whatsapp.send_message": true, "whatsapp.edit_template": true, "whatsapp.create_template": true, "whatsapp.delete_template": true, "whatsapp.export_contacts": true, "whatsapp.import_contacts": true, "whatsapp.manage_contacts": true, "whatsapp.manage_settings": true, "whatsapp.view_conversations": true, "whatsapp.send_template_message": true, "whatsapp.view_conversation_history": true}}]	a1e6b241-9b04-4f52-ad82-f87aa9da1e8a	\N
efe4641e-f0ad-438b-b0ff-44607b32bd58	5be7f91b-bed9-41e4-8fac-2c1cbf81d1b3	7f258702-b58d-4e7c-b08f-710c359250aa	EMP0067	vishnu	p	7676075377	vishnu@gmail.com	$argon2id$v=19$m=65536,p=4,t=3$2oAiy9763lSNcIQAHbvg1w$TJQtVjWas0NeGvgtRZY7U3R4WtbErL5/x69a7Wp+3FE	Telecaller	2026-10-24 00:00:00	\N	2026-12-15 10:55:29.935	ACTIVE	2026-10-24 06:07:51.298	2026-12-15 10:55:29.937	\N	[{"module": "Admissions", "subText": "Student application, approvals and enrollment portal", "permissions": {"edit": false, "view": false, "print": false, "create": false, "delete": false, "export": false, "approve": false}, "allowedActions": ["view", "create", "edit", "delete", "approve", "export", "print"], "actionPermissions": {"admissions.edit": false, "admissions.view": false, "admissions.cancel": false, "admissions.create": false, "admissions.delete": false, "admissions.export": false, "admissions.approve": false, "admissions.print_form": false, "admissions.generate_number": false}}, {"module": "Branch Settings", "subText": "Branch profile & system configuration parameters", "permissions": {"edit": false, "view": false}, "allowedActions": ["view", "edit"], "actionPermissions": {"settings.edit": false, "settings.view": false}}, {"module": "Branches", "subText": "Organization campus branches directory and setup", "permissions": {"edit": false, "view": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "export"], "actionPermissions": {"branches.edit": false, "branches.view": false, "branches.create": false, "branches.delete": false, "branches.export": false}}, {"module": "Communication", "subText": "SMS, Email & WhatsApp messaging logs", "permissions": {"view": false, "assign": false, "create": false, "export": false}, "allowedActions": ["view", "create", "assign", "export"], "actionPermissions": {"communication.view": false, "communication.assign": false, "communication.create": false, "communication.export": false}}, {"module": "Counseling", "subText": "Counseling & sessions schedule controls", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false, "approve": false}, "allowedActions": ["view", "create", "edit", "delete", "assign", "approve"], "actionPermissions": {"counseling.edit": false, "counseling.view": false, "counseling.assign": false, "counseling.create": false, "counseling.delete": false, "counseling.approve": false}}, {"module": "Dashboard", "subText": "Dashboard access and overview permissions", "permissions": {"view": true, "export": false}, "allowedActions": ["view", "export"], "actionPermissions": {"dashboard.view": true, "dashboard.export": false}}, {"module": "Documents", "subText": "Uploaded student certificates & files", "permissions": {"edit": false, "view": false, "create": false, "delete": false, "export": false, "approve": false}, "allowedActions": ["view", "create", "edit", "delete", "approve", "export"], "actionPermissions": {"documents.edit": false, "documents.view": false, "documents.create": false, "documents.delete": false, "documents.export": false, "documents.reject": false, "documents.verify": false, "documents.download": false}}, {"module": "Finance", "subText": "Fee payments, ledger & transaction records", "permissions": {"edit": false, "view": false, "print": false, "create": false, "delete": false, "export": false, "approve": false}, "allowedActions": ["view", "create", "edit", "delete", "approve", "export", "print"], "actionPermissions": {"finance.view": false, "finance.delete": false, "finance.refund": false, "finance.collect_fee": false, "finance.edit_payment": false, "finance.print_receipt": false, "finance.export_reports": false}}, {"module": "Follow-ups", "subText": "Follow-up management and log tracking", "permissions": {"edit": true, "view": true, "create": true, "delete": false}, "allowedActions": ["view", "create", "edit", "delete"], "actionPermissions": {"followups.edit": true, "followups.view": true, "followups.create": true, "followups.delete": false}}, {"module": "Integrations", "subText": "API keys, webhooks and lead source integrations", "permissions": {"edit": false, "view": false}, "allowedActions": ["view", "edit"], "actionPermissions": {"integrations.view": false, "integrations.manage": false}}, {"module": "Lead Management", "subText": "Lead capture, assignment, timeline tracking & bulk entry", "permissions": {"edit": true, "view": true, "assign": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "assign", "export"], "actionPermissions": {"leads.edit": true, "leads.view": true, "leads.assign": false, "leads.create": false, "leads.delete": false, "leads.export": false, "leads.import": false, "leads.bulk_add": false, "leads.transfer": false, "leads.add_single": false, "leads.view_timeline": true, "leads.merge_duplicates": true}}, {"module": "Masters", "subText": "Courses, batches, fee structures, lead sources & org setup", "permissions": {"edit": false, "view": false, "create": false, "delete": false, "export": false, "approve": false}, "allowedActions": ["view", "create", "edit", "delete", "approve", "export"], "actionPermissions": {"masters.edit": false, "masters.view": false, "masters.create": false, "masters.delete": false, "masters.activate": false, "masters.deactivate": false}}, {"module": "Meetings", "subText": "Campus visits and demo schedules", "permissions": {"edit": false, "view": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete"], "actionPermissions": {"meetings.edit": false, "meetings.view": false, "meetings.create": false, "meetings.delete": false}}, {"module": "Reports & Analytics", "subText": "Performance analytics, exports and PDF summary reports", "permissions": {"view": false, "print": false, "export": false}, "allowedActions": ["view", "export", "print"], "actionPermissions": {"reports.view": false, "reports.export_pdf": false, "reports.export_excel": false, "reports.print_reports": false}}, {"module": "Roles & Permissions", "subText": "Permission template matrix & access configuration", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false, "approve": false}, "allowedActions": ["view", "create", "edit", "delete", "assign", "approve"], "actionPermissions": {"roles.edit": false, "roles.view": false, "roles.create": false, "roles.delete": false, "roles.approve": false}}, {"module": "Students", "subText": "Enrolled student directory, ID cards and history", "permissions": {"edit": false, "view": false, "print": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "export", "print"], "actionPermissions": {"students.edit": false, "students.view": false, "students.create": false, "students.delete": false, "students.export": false, "students.view_history": false, "students.print_id_card": false}}, {"module": "Tasks & Calendar", "subText": "Staff schedule, reminders & task tracking", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete", "assign"], "actionPermissions": {"tasks.edit": false, "tasks.view": false, "tasks.create": false, "tasks.delete": false}}, {"module": "User Management", "subText": "Staff accounts, password resets & access rights control", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false, "export": false, "approve": false}, "allowedActions": ["view", "create", "edit", "delete", "assign", "approve", "export"], "actionPermissions": {"users.edit": false, "users.view": false, "users.assign": false, "users.create": false, "users.delete": false, "users.export": false, "users.activate": false, "users.deactivate": false, "users.reset_password": false}}, {"module": "WhatsApp", "subText": "Official WhatsApp messaging, templates & contacts management", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "assign", "export"], "actionPermissions": {"whatsapp.view": false, "whatsapp.send_message": false, "whatsapp.edit_template": false, "whatsapp.create_template": false, "whatsapp.delete_template": false, "whatsapp.export_contacts": false, "whatsapp.import_contacts": false, "whatsapp.manage_contacts": false, "whatsapp.manage_settings": false, "whatsapp.view_conversations": false, "whatsapp.send_template_message": false, "whatsapp.view_conversation_history": false}}]	3dbca653-f00e-48a5-a75e-23eac93d142e	\N
\.


--
-- Data for Name: webhook_logs; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.webhook_logs (id, organization_id, integration_id, provider, event_type, request_id, external_event_id, payload, status, error_message, received_at, processed_at) FROM stdin;
9ffbbcbd-a2ca-4130-8e6c-56f2287cedce	5be7f91b-bed9-41e4-8fac-2c1cbf81d1b3	\N	college_api_pull	connector.sync	sync-1795540782587	\N	{"summary": {"syncedAt": "2026-11-24T17:19:42.578Z", "totalErrors": 0, "sampleErrors": [], "totalCreated": 10, "totalFetched": 10, "totalDuplicates": 0}}	SUCCESS	\N	2026-11-24 17:19:42.589	2026-11-24 17:19:42.587
\.


--
-- Data for Name: whatsapp_automation_conditions; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.whatsapp_automation_conditions (id, automation_id, group_index, logical_operator, field, operator, value, created_at) FROM stdin;
\.


--
-- Data for Name: whatsapp_automation_executions; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.whatsapp_automation_executions (id, organization_id, branch_id, automation_id, status, total_recipients, sent_count, failed_count, started_at, completed_at, error_summary) FROM stdin;
\.


--
-- Data for Name: whatsapp_automation_logs; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.whatsapp_automation_logs (id, organization_id, automation_id, actor_id, action, details, created_at) FROM stdin;
\.


--
-- Data for Name: whatsapp_automations; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.whatsapp_automations (id, organization_id, branch_id, name, description, category, trigger_type, trigger_event, schedule_config, template_id, template_name, template_language, variable_mapping, recipient_type, start_date, end_date, timezone, quiet_hours_start, quiet_hours_end, status, next_execution_at, last_execution_at, messages_sent, failed_messages, created_by, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: whatsapp_conversation_states; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.whatsapp_conversation_states (id, organization_id, branch_id, phone_number, last_read_at, last_message_at, unread_count, is_muted, is_blocked, created_at, updated_at) FROM stdin;
3c38c9e3-2e65-4d5e-809b-56052b6ddeb9	5be7f91b-bed9-41e4-8fac-2c1cbf81d1b3	7f258702-b58d-4e7c-b08f-710c359250aa	9123456780	2026-12-15 10:55:04.895	\N	0	f	f	2026-12-15 10:55:01.459	2026-12-15 10:55:04.896
86a53cc8-db41-42a0-b5bb-838b1a39f49f	5be7f91b-bed9-41e4-8fac-2c1cbf81d1b3	7f258702-b58d-4e7c-b08f-710c359250aa	9822334455	2026-12-15 10:55:05.583	\N	0	f	f	2026-12-15 10:55:05.586	2026-12-15 10:55:05.586
52547048-1e90-4da6-aceb-107f787205b1	5be7f91b-bed9-41e4-8fac-2c1cbf81d1b3	7f258702-b58d-4e7c-b08f-710c359250aa	9876543210	2026-12-15 11:36:32.662	\N	0	f	f	2026-12-15 10:54:57.496	2026-12-15 11:36:32.663
40b4d1b9-8fda-4aae-af6d-2f76be6b4d54	5be7f91b-bed9-41e4-8fac-2c1cbf81d1b3	7f258702-b58d-4e7c-b08f-710c359250aa	9845012345	2026-12-15 11:37:36.864	\N	0	f	f	2026-12-15 10:55:00.383	2026-12-15 11:37:36.865
800f665e-a8e7-413a-b507-7675e0128821	5be7f91b-bed9-41e4-8fac-2c1cbf81d1b3	7f258702-b58d-4e7c-b08f-710c359250aa	9845123999	2026-12-15 11:48:29.963	\N	0	f	f	2026-12-15 10:55:00.954	2026-12-15 11:48:29.965
9a8f4147-4dfe-476d-a81d-9031f9554ae3	5be7f91b-bed9-41e4-8fac-2c1cbf81d1b3	7f258702-b58d-4e7c-b08f-710c359250aa	9888695451	2026-12-15 11:48:32.432	\N	0	f	f	2026-12-15 10:55:02.441	2026-12-15 11:48:32.433
\.


--
-- Data for Name: whatsapp_messages; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.whatsapp_messages (id, branch_id, lead_phone, sender, message_text, message_id, "timestamp", created_at, media_type, media_url, media_filename, media_mime_type, meta_media_id, delivery_status, delivered_at, read_at, failed_at, error_message, sender_name, raw_payload) FROM stdin;
\.


--
-- Data for Name: whatsapp_opt_outs; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.whatsapp_opt_outs (id, organization_id, phone_number, reason, opted_out_at, source) FROM stdin;
\.


--
-- Data for Name: whatsapp_scheduled_messages; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.whatsapp_scheduled_messages (id, organization_id, branch_id, automation_id, execution_id, idempotency_key, recipient_phone, recipient_name, entity_type, entity_id, template_name, resolved_variables, scheduled_for, sent_at, status, whatsapp_message_id, delivery_status, retry_count, error_message, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: whatsapp_templates; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.whatsapp_templates (id, organization_id, branch_id, name, meta_template_id, category, language, status, rejected_reason, body_text, header_type, header_content, footer_text, buttons, variables, meta_components, meta_synced, last_synced_at, created_by_id, created_at, updated_at) FROM stdin;
76956054-7388-4ca8-b5df-f39f24ecf320	5be7f91b-bed9-41e4-8fac-2c1cbf81d1b3	7f258702-b58d-4e7c-b08f-710c359250aa	mmm	1821529635788883	MARKETING	en	APPROVED	NONE	admission	IMAGE	https://scontent.whatsapp.net/v/t61.29466-34/941441648_1821529645788882_5180849390328634838_n.jpg?ccb=1-7&_nc_sid=8b1bef&_nc_ohc=XSzFD41M_C8Q7kNvwG-gW81&_nc_oc=AdpXH5YI6amaQtIPmzWSLnC-XZyKfEQf2tRt0JwfGFcDeVz0JA2dPW3HF-O0B-BYUw1gn7gEeFk0QuD3YFwcrZeJ&_nc_zt=3&_nc_ht=scontent.whatsapp.net&edm=AH51TzQEAAAA&_nc_gid=8UC1XNsxzFozK5ZVJSnl5g&_nc_tpa=Q5bMBQImkWIz2vcHOgGnfE4WtQ2KR_bdt7oOli67TsLFhTSKOBbzKsej61RIhwS8s7r6ph-MUZYnvGLkqw&oh=01_Q5Aa6QE9Eox7QkM_vEcgOPG-LnnMJA_51e5JYy082Jm20qMKnw&oe=6B477FEB	\N	[]	\N	[{"type": "HEADER", "format": "IMAGE", "example": {"header_handle": ["https://scontent.whatsapp.net/v/t61.29466-34/941441648_1821529645788882_5180849390328634838_n.jpg?ccb=1-7&_nc_sid=8b1bef&_nc_ohc=XSzFD41M_C8Q7kNvwEj-tpp&_nc_oc=Ado-YwRVN1nlF-6ZZm0IkQBlRZcQ8l-OQOyT_HsBiv9fphuYhTmRiDfu9hGiN1pUzfc&_nc_zt=3&_nc_ht=scontent.whatsapp.net&edm=AH51TzQEAAAA&_nc_gid=0pNSZ7kVNsHPn5mr3F7E9Q&_nc_tpa=Q5bMBQJZbXUMiYY42u9EE5TAqSfnsrWUiEua2bCM7-isMquBSKgYs9Vy4C48g91OOEkpwFY8s1CwzyiJ4A&oh=01_Q5Aa6QGH22GG8zuNbgOtyXi-eAnHvXHB25r3ETLhZCqBraSEVw&oe=6B4860EB"]}}, {"text": "admission", "type": "BODY"}]	t	2026-12-15 07:16:52.761	\N	2026-12-14 16:06:22.396	2026-12-15 07:16:52.771
fdb62b95-a68c-40bc-b072-fdac6bb5e7b1	5be7f91b-bed9-41e4-8fac-2c1cbf81d1b3	7f258702-b58d-4e7c-b08f-710c359250aa	testing	2648223295678510	UTILITY	en	APPROVED	NONE	This is a reminder that your fee payment is pending. Kindly clear the outstanding balance before the due date to avoid any inconvenience.	NONE	\N	\N	[]	\N	[{"text": "This is a reminder that your fee payment is pending. Kindly clear the outstanding balance before the due date to avoid any inconvenience.", "type": "BODY"}]	t	2026-12-15 07:16:52.788	\N	2026-12-14 16:06:22.415	2026-12-15 07:16:52.79
d68d8676-d2f6-46a6-a536-73cf14e057fd	5be7f91b-bed9-41e4-8fac-2c1cbf81d1b3	7f258702-b58d-4e7c-b08f-710c359250aa	counseling_session_update	2261935384723245	UTILITY	en	APPROVED	NONE	Hello {{1}}, your counseling session for {{2}} is confirmed for {{3}} at {{4}} with counselor {{5}}.\n\nMeeting link: {{6}}\n\nThank you from {{7}} Team.	NONE	\N	\N	[]	\N	[{"text": "Hello {{1}}, your counseling session for {{2}} is confirmed for {{3}} at {{4}} with counselor {{5}}.\\n\\nMeeting link: {{6}}\\n\\nThank you from {{7}} Team.", "type": "BODY", "example": {"body_text": [["Student", "Course", "30 Nov 2026", "03:00 PM", "Counselor", "https://meet.google.com/abc-defg-hij", "V-TECH"]]}}]	t	2026-12-15 07:16:52.796	\N	2026-12-14 16:06:22.434	2026-12-15 07:16:52.798
314f0f5c-33aa-4b3b-9527-50683ff928a8	5be7f91b-bed9-41e4-8fac-2c1cbf81d1b3	7f258702-b58d-4e7c-b08f-710c359250aa	counseling_meeting_invite	4578157942427338	UTILITY	en	APPROVED	NONE	Dear {{1}}, your video counseling session for {{2}} is confirmed.\n\nDate: {{3}}\nTime: {{4}}\nCounselor: {{5}}\nGoogle Meet Link: {{6}}\n\nPlease join on time.\nWarm regards,\n{{7}} Team.	NONE	\N	\N	[]	\N	[{"text": "Dear {{1}}, your video counseling session for {{2}} is confirmed.\\n\\nDate: {{3}}\\nTime: {{4}}\\nCounselor: {{5}}\\nGoogle Meet Link: {{6}}\\n\\nPlease join on time.\\nWarm regards,\\n{{7}} Team.", "type": "BODY", "example": {"body_text": [["SHADOW", "MCA", "2026-11-30", "03:00 PM", "Ram s", "https://meet.google.com/cew-scii-adc", "V-TECH SOLUTIONS"]]}}]	t	2026-12-15 07:16:52.805	\N	2026-12-14 16:06:22.445	2026-12-15 07:16:52.807
bf85aff3-cd7b-4c02-a562-931c6c6e793e	5be7f91b-bed9-41e4-8fac-2c1cbf81d1b3	7f258702-b58d-4e7c-b08f-710c359250aa	admission	956977770610290	UTILITY	en	APPROVED	NONE	Hi {{1}},\nYour admission for {{2}} has been confirmed.\nPlease complete the next steps to get started.	NONE	\N	For any help, reply to this message.	[{"text": "View Course Details", "type": "QUICK_REPLY"}]	\N	[{"text": "Hi {{1}},\\nYour admission for {{2}} has been confirmed.\\nPlease complete the next steps to get started.", "type": "BODY", "example": {"body_text": [["Venkat", "BCA"]]}}, {"text": "For any help, reply to this message.", "type": "FOOTER"}, {"type": "BUTTONS", "buttons": [{"text": "View Course Details", "type": "QUICK_REPLY"}]}]	t	2026-12-15 07:16:52.824	\N	2026-12-14 16:06:22.469	2026-12-15 07:16:52.826
f95015ca-573b-4284-8c2a-b312743ce35a	5be7f91b-bed9-41e4-8fac-2c1cbf81d1b3	7f258702-b58d-4e7c-b08f-710c359250aa	hello_world	2324458705032376	UTILITY	en_US	APPROVED	NONE	Welcome and congratulations!! This message demonstrates your ability to send a WhatsApp message notification from the Cloud API, hosted by Meta. Thank you for taking the time to test with us.	TEXT	\N	WhatsApp Business Platform sample message	[]	\N	[{"text": "Hello World", "type": "HEADER", "format": "TEXT"}, {"text": "Welcome and congratulations!! This message demonstrates your ability to send a WhatsApp message notification from the Cloud API, hosted by Meta. Thank you for taking the time to test with us.", "type": "BODY"}, {"text": "WhatsApp Business Platform sample message", "type": "FOOTER"}]	t	2026-12-15 07:16:52.832	\N	2026-12-14 16:06:22.48	2026-12-15 07:16:52.835
b249b098-54e5-46f2-8957-2f78bc8c6116	5be7f91b-bed9-41e4-8fac-2c1cbf81d1b3	7f258702-b58d-4e7c-b08f-710c359250aa	test1_v2	1120053223993963	MARKETING	en	APPROVED	NONE	mmm	IMAGE	https://scontent.whatsapp.net/v/t61.29466-34/920310425_1120053237327295_6394649129415224688_n.jpg?ccb=1-7&_nc_sid=8b1bef&_nc_ohc=sW4DbbiIuroQ7kNvwEU_YI-&_nc_oc=AdpHFCFpzk7zoLs8oWUMrICBPEKlfgo4AqweIazCVxI7Hoos94zLQv6E1ie2HVzw6chWDeZQOMbeD2NJ5ql45CnQ&_nc_zt=3&_nc_ht=scontent.whatsapp.net&edm=AH51TzQEAAAA&_nc_gid=8UC1XNsxzFozK5ZVJSnl5g&_nc_tpa=Q5bMBQKnRW-pgzkVBZoWLCztokCPSMLI4WfocXrk3o6_ZaDbED2VYk9C5l5wUTNiMCTPes5BZizwHWDVAA&oh=01_Q5Aa6QG3KkUjHrLBRw4hxQ4PkhaaxYJwBja4u0dDIZ5JeRgPFw&oe=6B479E76	\N	[{"text": "abc", "type": "QUICK_REPLY"}, {"text": "pqr", "type": "QUICK_REPLY"}]	\N	[{"type": "HEADER", "format": "IMAGE", "example": {"header_handle": ["https://scontent.whatsapp.net/v/t61.29466-34/920310425_1120053237327295_6394649129415224688_n.jpg?ccb=1-7&_nc_sid=8b1bef&_nc_ohc=sW4DbbiIuroQ7kNvwFQZpgb&_nc_oc=AdrYrTSAHw7xRWOrzLFkaciyI7NgU0kYvS5DJbPkbN5ChvOxt30lIY-0LWLVDAAFOuI&_nc_zt=3&_nc_ht=scontent.whatsapp.net&edm=AH51TzQEAAAA&_nc_gid=0pNSZ7kVNsHPn5mr3F7E9Q&_nc_tpa=Q5bMBQIgfRrwIx6woDhS16atY1QugxAtlPboZpmey-IlBiJEfU3StnSCLLIylqfN1FvJERLv24oIFNNrrQ&oh=01_Q5Aa6QG31o7QJnYjyo2i5fkIhij1YBz3C5a7vV97nm29eIl1aw&oe=6B484736"]}}, {"text": "mmm", "type": "BODY"}, {"type": "BUTTONS", "buttons": [{"text": "abc", "type": "QUICK_REPLY"}, {"text": "pqr", "type": "QUICK_REPLY"}]}]	t	2026-12-15 07:16:52.811	\N	2026-12-14 16:06:22.457	2026-12-15 07:16:52.813
\.


--
-- Name: _prisma_migrations _prisma_migrations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public._prisma_migrations
    ADD CONSTRAINT _prisma_migrations_pkey PRIMARY KEY (id);


--
-- Name: api_keys api_keys_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.api_keys
    ADD CONSTRAINT api_keys_pkey PRIMARY KEY (id);


--
-- Name: branch_integrations branch_integrations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.branch_integrations
    ADD CONSTRAINT branch_integrations_pkey PRIMARY KEY (id);


--
-- Name: branches branches_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.branches
    ADD CONSTRAINT branches_pkey PRIMARY KEY (id);


--
-- Name: broadcast_campaigns broadcast_campaigns_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.broadcast_campaigns
    ADD CONSTRAINT broadcast_campaigns_pkey PRIMARY KEY (id);


--
-- Name: broadcast_recipients broadcast_recipients_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.broadcast_recipients
    ADD CONSTRAINT broadcast_recipients_pkey PRIMARY KEY (id);


--
-- Name: counseling_sessions counseling_sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.counseling_sessions
    ADD CONSTRAINT counseling_sessions_pkey PRIMARY KEY (id);


--
-- Name: crafzio_audit_logs crafzio_audit_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.crafzio_audit_logs
    ADD CONSTRAINT crafzio_audit_logs_pkey PRIMARY KEY (id);


--
-- Name: crafzio_settings crafzio_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.crafzio_settings
    ADD CONSTRAINT crafzio_settings_pkey PRIMARY KEY (id);


--
-- Name: integrations integrations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.integrations
    ADD CONSTRAINT integrations_pkey PRIMARY KEY (id);


--
-- Name: lead_audit_logs lead_audit_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lead_audit_logs
    ADD CONSTRAINT lead_audit_logs_pkey PRIMARY KEY (id);


--
-- Name: lead_followups lead_followups_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lead_followups
    ADD CONSTRAINT lead_followups_pkey PRIMARY KEY (id);


--
-- Name: lead_occurrences lead_occurrences_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lead_occurrences
    ADD CONSTRAINT lead_occurrences_pkey PRIMARY KEY (id);


--
-- Name: lead_sources lead_sources_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lead_sources
    ADD CONSTRAINT lead_sources_pkey PRIMARY KEY (id);


--
-- Name: lead_timeline_events lead_timeline_events_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lead_timeline_events
    ADD CONSTRAINT lead_timeline_events_pkey PRIMARY KEY (id);


--
-- Name: leads leads_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.leads
    ADD CONSTRAINT leads_pkey PRIMARY KEY (id);


--
-- Name: master_records master_records_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.master_records
    ADD CONSTRAINT master_records_pkey PRIMARY KEY (id);


--
-- Name: notifications notifications_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_pkey PRIMARY KEY (id);


--
-- Name: organizations organizations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.organizations
    ADD CONSTRAINT organizations_pkey PRIMARY KEY (id);


--
-- Name: permission_templates permission_templates_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.permission_templates
    ADD CONSTRAINT permission_templates_pkey PRIMARY KEY (id);


--
-- Name: permissions permissions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.permissions
    ADD CONSTRAINT permissions_pkey PRIMARY KEY (id);


--
-- Name: subscription_plans subscription_plans_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscription_plans
    ADD CONSTRAINT subscription_plans_pkey PRIMARY KEY (id);


--
-- Name: subscriptions subscriptions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscriptions
    ADD CONSTRAINT subscriptions_pkey PRIMARY KEY (id);


--
-- Name: system_modules system_modules_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.system_modules
    ADD CONSTRAINT system_modules_pkey PRIMARY KEY (id);


--
-- Name: user_activity_logs user_activity_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_activity_logs
    ADD CONSTRAINT user_activity_logs_pkey PRIMARY KEY (id);


--
-- Name: user_dashboard_preferences user_dashboard_preferences_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_dashboard_preferences
    ADD CONSTRAINT user_dashboard_preferences_pkey PRIMARY KEY (id);


--
-- Name: user_documents user_documents_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_documents
    ADD CONSTRAINT user_documents_pkey PRIMARY KEY (id);


--
-- Name: user_sessions user_sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_sessions
    ADD CONSTRAINT user_sessions_pkey PRIMARY KEY (id);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: webhook_logs webhook_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.webhook_logs
    ADD CONSTRAINT webhook_logs_pkey PRIMARY KEY (id);


--
-- Name: whatsapp_automation_conditions whatsapp_automation_conditions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.whatsapp_automation_conditions
    ADD CONSTRAINT whatsapp_automation_conditions_pkey PRIMARY KEY (id);


--
-- Name: whatsapp_automation_executions whatsapp_automation_executions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.whatsapp_automation_executions
    ADD CONSTRAINT whatsapp_automation_executions_pkey PRIMARY KEY (id);


--
-- Name: whatsapp_automation_logs whatsapp_automation_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.whatsapp_automation_logs
    ADD CONSTRAINT whatsapp_automation_logs_pkey PRIMARY KEY (id);


--
-- Name: whatsapp_automations whatsapp_automations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.whatsapp_automations
    ADD CONSTRAINT whatsapp_automations_pkey PRIMARY KEY (id);


--
-- Name: whatsapp_conversation_states whatsapp_conversation_states_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.whatsapp_conversation_states
    ADD CONSTRAINT whatsapp_conversation_states_pkey PRIMARY KEY (id);


--
-- Name: whatsapp_messages whatsapp_messages_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.whatsapp_messages
    ADD CONSTRAINT whatsapp_messages_pkey PRIMARY KEY (id);


--
-- Name: whatsapp_opt_outs whatsapp_opt_outs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.whatsapp_opt_outs
    ADD CONSTRAINT whatsapp_opt_outs_pkey PRIMARY KEY (id);


--
-- Name: whatsapp_scheduled_messages whatsapp_scheduled_messages_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.whatsapp_scheduled_messages
    ADD CONSTRAINT whatsapp_scheduled_messages_pkey PRIMARY KEY (id);


--
-- Name: whatsapp_templates whatsapp_templates_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.whatsapp_templates
    ADD CONSTRAINT whatsapp_templates_pkey PRIMARY KEY (id);


--
-- Name: idx_activity_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_activity_user ON public.user_activity_logs USING btree (user_id);


--
-- Name: idx_api_key_org; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_api_key_org ON public.api_keys USING btree (organization_id);


--
-- Name: idx_api_key_prefix; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_api_key_prefix ON public.api_keys USING btree (key_prefix);


--
-- Name: idx_api_key_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_api_key_status ON public.api_keys USING btree (status);


--
-- Name: idx_audit_org; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_audit_org ON public.lead_audit_logs USING btree (organization_id);


--
-- Name: idx_audit_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_audit_user ON public.lead_audit_logs USING btree (user_id);


--
-- Name: idx_branch_integration_branch; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_branch_integration_branch ON public.branch_integrations USING btree (branch_id);


--
-- Name: idx_branch_integration_org; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_branch_integration_org ON public.branch_integrations USING btree (organization_id);


--
-- Name: idx_branch_org; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_branch_org ON public.branches USING btree (organization_id);


--
-- Name: idx_branch_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_branch_status ON public.branches USING btree (status);


--
-- Name: idx_broadcast_campaign_branch; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_broadcast_campaign_branch ON public.broadcast_campaigns USING btree (branch_id);


--
-- Name: idx_broadcast_campaign_created_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_broadcast_campaign_created_at ON public.broadcast_campaigns USING btree (created_at);


--
-- Name: idx_broadcast_campaign_org; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_broadcast_campaign_org ON public.broadcast_campaigns USING btree (organization_id);


--
-- Name: idx_broadcast_campaign_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_broadcast_campaign_status ON public.broadcast_campaigns USING btree (status);


--
-- Name: idx_broadcast_recipient_camp_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_broadcast_recipient_camp_status ON public.broadcast_recipients USING btree (campaign_id, status);


--
-- Name: idx_broadcast_recipient_msg_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_broadcast_recipient_msg_id ON public.broadcast_recipients USING btree (whatsapp_message_id);


--
-- Name: idx_broadcast_recipient_org; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_broadcast_recipient_org ON public.broadcast_recipients USING btree (organization_id);


--
-- Name: idx_broadcast_recipient_phone; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_broadcast_recipient_phone ON public.broadcast_recipients USING btree (phone_number);


--
-- Name: idx_counseling_counselor_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_counseling_counselor_status ON public.counseling_sessions USING btree (counselor_id, status, scheduled_at);


--
-- Name: idx_counseling_lead_scheduled; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_counseling_lead_scheduled ON public.counseling_sessions USING btree (lead_id, scheduled_at);


--
-- Name: idx_counseling_org_branch_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_counseling_org_branch_status ON public.counseling_sessions USING btree (organization_id, branch_id, status);


--
-- Name: idx_counseling_scheduled_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_counseling_scheduled_at ON public.counseling_sessions USING btree (scheduled_at);


--
-- Name: idx_crafzio_audit_org; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_crafzio_audit_org ON public.crafzio_audit_logs USING btree (organization_id);


--
-- Name: idx_dashboard_pref_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_dashboard_pref_user ON public.user_dashboard_preferences USING btree (user_id);


--
-- Name: idx_document_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_document_user ON public.user_documents USING btree (user_id);


--
-- Name: idx_followup_assigned_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_followup_assigned_status ON public.lead_followups USING btree (assigned_user_id, status, scheduled_at);


--
-- Name: idx_followup_lead_scheduled; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_followup_lead_scheduled ON public.lead_followups USING btree (lead_id, scheduled_at);


--
-- Name: idx_followup_org_branch_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_followup_org_branch_status ON public.lead_followups USING btree (organization_id, branch_id, status);


--
-- Name: idx_followup_scheduled_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_followup_scheduled_at ON public.lead_followups USING btree (scheduled_at);


--
-- Name: idx_integration_branch; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_integration_branch ON public.integrations USING btree (branch_id);


--
-- Name: idx_integration_org; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_integration_org ON public.integrations USING btree (organization_id);


--
-- Name: idx_integration_provider; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_integration_provider ON public.integrations USING btree (provider);


--
-- Name: idx_lead_assigned_counselor; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lead_assigned_counselor ON public.leads USING btree (assigned_counselor_id);


--
-- Name: idx_lead_assigned_telecaller; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lead_assigned_telecaller ON public.leads USING btree (assigned_telecaller_id);


--
-- Name: idx_lead_assigned_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lead_assigned_user ON public.leads USING btree (organization_id, assigned_user_id);


--
-- Name: idx_lead_branch; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lead_branch ON public.leads USING btree (branch_id);


--
-- Name: idx_lead_created_by; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lead_created_by ON public.leads USING btree (created_by);


--
-- Name: idx_lead_org_branch_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lead_org_branch_status ON public.leads USING btree (organization_id, branch_id, status);


--
-- Name: idx_lead_org_mobile; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lead_org_mobile ON public.leads USING btree (organization_id, mobile);


--
-- Name: idx_lead_source_org; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lead_source_org ON public.lead_sources USING btree (organization_id);


--
-- Name: idx_lead_source_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lead_source_status ON public.lead_sources USING btree (status);


--
-- Name: idx_master_branch; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_master_branch ON public.master_records USING btree (branch);


--
-- Name: idx_master_category; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_master_category ON public.master_records USING btree (category);


--
-- Name: idx_notification_branch; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_notification_branch ON public.notifications USING btree (branch_id);


--
-- Name: idx_notification_created_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_notification_created_at ON public.notifications USING btree (created_at);


--
-- Name: idx_notification_org; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_notification_org ON public.notifications USING btree (organization_id);


--
-- Name: idx_notification_user_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_notification_user_status ON public.notifications USING btree (user_id, status);


--
-- Name: idx_occurrence_org_mobile; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_occurrence_org_mobile ON public.lead_occurrences USING btree (organization_id, mobile);


--
-- Name: idx_occurrence_primary; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_occurrence_primary ON public.lead_occurrences USING btree (primary_lead_id);


--
-- Name: idx_occurrence_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_occurrence_user ON public.lead_occurrences USING btree (submitted_by);


--
-- Name: idx_permission_module; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_permission_module ON public.permissions USING btree (module_id);


--
-- Name: idx_permission_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_permission_status ON public.permissions USING btree (status);


--
-- Name: idx_permission_template_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_permission_template_status ON public.permission_templates USING btree (status);


--
-- Name: idx_session_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_session_user ON public.user_sessions USING btree (user_id);


--
-- Name: idx_subscription_org; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_subscription_org ON public.subscriptions USING btree (organization_id);


--
-- Name: idx_subscription_plan; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_subscription_plan ON public.subscriptions USING btree (plan_id);


--
-- Name: idx_timeline_lead_created; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_timeline_lead_created ON public.lead_timeline_events USING btree (lead_id, created_at);


--
-- Name: idx_timeline_org_branch; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_timeline_org_branch ON public.lead_timeline_events USING btree (organization_id, branch_id);


--
-- Name: idx_user_branch; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_user_branch ON public.users USING btree (branch_id);


--
-- Name: idx_user_org; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_user_org ON public.users USING btree (organization_id);


--
-- Name: idx_user_perm_template; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_user_perm_template ON public.users USING btree (permission_template_id);


--
-- Name: idx_user_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_user_status ON public.users USING btree (status);


--
-- Name: idx_wa_auto_branch; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_wa_auto_branch ON public.whatsapp_automations USING btree (branch_id);


--
-- Name: idx_wa_auto_category; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_wa_auto_category ON public.whatsapp_automations USING btree (category);


--
-- Name: idx_wa_auto_cond_auto; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_wa_auto_cond_auto ON public.whatsapp_automation_conditions USING btree (automation_id);


--
-- Name: idx_wa_auto_exec_org_auto; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_wa_auto_exec_org_auto ON public.whatsapp_automation_executions USING btree (organization_id, automation_id);


--
-- Name: idx_wa_auto_log_org_auto; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_wa_auto_log_org_auto ON public.whatsapp_automation_logs USING btree (organization_id, automation_id);


--
-- Name: idx_wa_auto_org_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_wa_auto_org_status ON public.whatsapp_automations USING btree (organization_id, status);


--
-- Name: idx_wa_sched_auto; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_wa_sched_auto ON public.whatsapp_scheduled_messages USING btree (automation_id);


--
-- Name: idx_wa_sched_org_status_time; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_wa_sched_org_status_time ON public.whatsapp_scheduled_messages USING btree (organization_id, status, scheduled_for);


--
-- Name: idx_webhook_log_org; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_webhook_log_org ON public.webhook_logs USING btree (organization_id);


--
-- Name: idx_webhook_provider_event; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_webhook_provider_event ON public.webhook_logs USING btree (provider, external_event_id);


--
-- Name: idx_whatsapp_conv_branch; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_whatsapp_conv_branch ON public.whatsapp_conversation_states USING btree (branch_id);


--
-- Name: idx_whatsapp_conv_org; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_whatsapp_conv_org ON public.whatsapp_conversation_states USING btree (organization_id);


--
-- Name: idx_whatsapp_message_branch; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_whatsapp_message_branch ON public.whatsapp_messages USING btree (branch_id);


--
-- Name: idx_whatsapp_message_phone; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_whatsapp_message_phone ON public.whatsapp_messages USING btree (lead_phone);


--
-- Name: idx_whatsapp_message_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_whatsapp_message_status ON public.whatsapp_messages USING btree (delivery_status);


--
-- Name: idx_whatsapp_opt_out_phone; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_whatsapp_opt_out_phone ON public.whatsapp_opt_outs USING btree (phone_number);


--
-- Name: idx_whatsapp_template_branch; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_whatsapp_template_branch ON public.whatsapp_templates USING btree (branch_id);


--
-- Name: idx_whatsapp_template_org; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_whatsapp_template_org ON public.whatsapp_templates USING btree (organization_id);


--
-- Name: idx_whatsapp_template_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_whatsapp_template_status ON public.whatsapp_templates USING btree (status);


--
-- Name: leads_lead_number_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX leads_lead_number_key ON public.leads USING btree (lead_number);


--
-- Name: meta_template_id_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX meta_template_id_key ON public.whatsapp_templates USING btree (meta_template_id) WHERE (meta_template_id IS NOT NULL);


--
-- Name: organizations_organization_code_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX organizations_organization_code_key ON public.organizations USING btree (organization_code);


--
-- Name: permission_templates_name_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX permission_templates_name_key ON public.permission_templates USING btree (name);


--
-- Name: permissions_action_key_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX permissions_action_key_key ON public.permissions USING btree (action_key);


--
-- Name: subscription_plans_name_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX subscription_plans_name_key ON public.subscription_plans USING btree (name);


--
-- Name: system_modules_name_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX system_modules_name_key ON public.system_modules USING btree (name);


--
-- Name: uniq_branch_provider; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uniq_branch_provider ON public.branch_integrations USING btree (branch_id, provider);


--
-- Name: uniq_lead_source_org_name; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uniq_lead_source_org_name ON public.lead_sources USING btree (organization_id, name);


--
-- Name: uniq_whatsapp_conv_branch_phone; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uniq_whatsapp_conv_branch_phone ON public.whatsapp_conversation_states USING btree (branch_id, phone_number);


--
-- Name: uniq_whatsapp_opt_out_org_phone; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uniq_whatsapp_opt_out_org_phone ON public.whatsapp_opt_outs USING btree (organization_id, phone_number);


--
-- Name: uniq_whatsapp_template_org_name_lang; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uniq_whatsapp_template_org_name_lang ON public.whatsapp_templates USING btree (organization_id, name, language);


--
-- Name: user_dashboard_preferences_user_id_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX user_dashboard_preferences_user_id_key ON public.user_dashboard_preferences USING btree (user_id);


--
-- Name: users_email_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX users_email_key ON public.users USING btree (email);


--
-- Name: users_employee_code_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX users_employee_code_key ON public.users USING btree (employee_code);


--
-- Name: whatsapp_scheduled_messages_idempotency_key_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX whatsapp_scheduled_messages_idempotency_key_key ON public.whatsapp_scheduled_messages USING btree (idempotency_key);


--
-- Name: whatsapp_templates_meta_template_id_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX whatsapp_templates_meta_template_id_key ON public.whatsapp_templates USING btree (meta_template_id);


--
-- Name: api_keys api_keys_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.api_keys
    ADD CONSTRAINT api_keys_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: api_keys api_keys_integration_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.api_keys
    ADD CONSTRAINT api_keys_integration_id_fkey FOREIGN KEY (integration_id) REFERENCES public.integrations(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: api_keys api_keys_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.api_keys
    ADD CONSTRAINT api_keys_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: user_activity_logs fk_activity_user; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_activity_logs
    ADD CONSTRAINT fk_activity_user FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: branch_integrations fk_branch_integration_branch; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.branch_integrations
    ADD CONSTRAINT fk_branch_integration_branch FOREIGN KEY (branch_id) REFERENCES public.branches(id) ON DELETE CASCADE;


--
-- Name: branches fk_branch_org; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.branches
    ADD CONSTRAINT fk_branch_org FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON DELETE CASCADE;


--
-- Name: broadcast_campaigns fk_broadcast_campaign_branch; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.broadcast_campaigns
    ADD CONSTRAINT fk_broadcast_campaign_branch FOREIGN KEY (branch_id) REFERENCES public.branches(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: broadcast_campaigns fk_broadcast_campaign_org; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.broadcast_campaigns
    ADD CONSTRAINT fk_broadcast_campaign_org FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: broadcast_campaigns fk_broadcast_campaign_user; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.broadcast_campaigns
    ADD CONSTRAINT fk_broadcast_campaign_user FOREIGN KEY (created_by) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: broadcast_recipients fk_broadcast_recipient_branch; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.broadcast_recipients
    ADD CONSTRAINT fk_broadcast_recipient_branch FOREIGN KEY (branch_id) REFERENCES public.branches(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: broadcast_recipients fk_broadcast_recipient_campaign; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.broadcast_recipients
    ADD CONSTRAINT fk_broadcast_recipient_campaign FOREIGN KEY (campaign_id) REFERENCES public.broadcast_campaigns(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: broadcast_recipients fk_broadcast_recipient_org; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.broadcast_recipients
    ADD CONSTRAINT fk_broadcast_recipient_org FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: counseling_sessions fk_counseling_branch; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.counseling_sessions
    ADD CONSTRAINT fk_counseling_branch FOREIGN KEY (branch_id) REFERENCES public.branches(id) ON DELETE CASCADE;


--
-- Name: counseling_sessions fk_counseling_completed_by; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.counseling_sessions
    ADD CONSTRAINT fk_counseling_completed_by FOREIGN KEY (completed_by) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: counseling_sessions fk_counseling_counselor; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.counseling_sessions
    ADD CONSTRAINT fk_counseling_counselor FOREIGN KEY (counselor_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: counseling_sessions fk_counseling_created_by; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.counseling_sessions
    ADD CONSTRAINT fk_counseling_created_by FOREIGN KEY (created_by) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: counseling_sessions fk_counseling_lead; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.counseling_sessions
    ADD CONSTRAINT fk_counseling_lead FOREIGN KEY (lead_id) REFERENCES public.leads(id) ON DELETE CASCADE;


--
-- Name: counseling_sessions fk_counseling_org; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.counseling_sessions
    ADD CONSTRAINT fk_counseling_org FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON DELETE CASCADE;


--
-- Name: user_dashboard_preferences fk_dashboard_pref_user; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_dashboard_preferences
    ADD CONSTRAINT fk_dashboard_pref_user FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: user_documents fk_document_user; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_documents
    ADD CONSTRAINT fk_document_user FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: lead_followups fk_followup_assigned_user; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lead_followups
    ADD CONSTRAINT fk_followup_assigned_user FOREIGN KEY (assigned_user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: lead_followups fk_followup_branch; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lead_followups
    ADD CONSTRAINT fk_followup_branch FOREIGN KEY (branch_id) REFERENCES public.branches(id) ON DELETE CASCADE;


--
-- Name: lead_followups fk_followup_completed_by; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lead_followups
    ADD CONSTRAINT fk_followup_completed_by FOREIGN KEY (completed_by) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: lead_followups fk_followup_created_by; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lead_followups
    ADD CONSTRAINT fk_followup_created_by FOREIGN KEY (created_by) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: lead_followups fk_followup_lead; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lead_followups
    ADD CONSTRAINT fk_followup_lead FOREIGN KEY (lead_id) REFERENCES public.leads(id) ON DELETE CASCADE;


--
-- Name: lead_followups fk_followup_org; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lead_followups
    ADD CONSTRAINT fk_followup_org FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON DELETE CASCADE;


--
-- Name: lead_followups fk_followup_rescheduled_from; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lead_followups
    ADD CONSTRAINT fk_followup_rescheduled_from FOREIGN KEY (rescheduled_from_id) REFERENCES public.lead_followups(id) ON DELETE SET NULL;


--
-- Name: leads fk_lead_assigned_counselor; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.leads
    ADD CONSTRAINT fk_lead_assigned_counselor FOREIGN KEY (assigned_counselor_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: leads fk_lead_assigned_telecaller; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.leads
    ADD CONSTRAINT fk_lead_assigned_telecaller FOREIGN KEY (assigned_telecaller_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: leads fk_lead_assigned_user; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.leads
    ADD CONSTRAINT fk_lead_assigned_user FOREIGN KEY (assigned_user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: notifications fk_notification_branch; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT fk_notification_branch FOREIGN KEY (branch_id) REFERENCES public.branches(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: notifications fk_notification_org; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT fk_notification_org FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: notifications fk_notification_user; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT fk_notification_user FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: permissions fk_permission_module; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.permissions
    ADD CONSTRAINT fk_permission_module FOREIGN KEY (module_id) REFERENCES public.system_modules(id) ON DELETE CASCADE;


--
-- Name: user_sessions fk_session_user; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_sessions
    ADD CONSTRAINT fk_session_user FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: subscriptions fk_subscription_org; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscriptions
    ADD CONSTRAINT fk_subscription_org FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: subscriptions fk_subscription_plan; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subscriptions
    ADD CONSTRAINT fk_subscription_plan FOREIGN KEY (plan_id) REFERENCES public.subscription_plans(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: lead_timeline_events fk_timeline_branch; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lead_timeline_events
    ADD CONSTRAINT fk_timeline_branch FOREIGN KEY (branch_id) REFERENCES public.branches(id) ON DELETE CASCADE;


--
-- Name: lead_timeline_events fk_timeline_lead; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lead_timeline_events
    ADD CONSTRAINT fk_timeline_lead FOREIGN KEY (lead_id) REFERENCES public.leads(id) ON DELETE CASCADE;


--
-- Name: lead_timeline_events fk_timeline_org; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lead_timeline_events
    ADD CONSTRAINT fk_timeline_org FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON DELETE CASCADE;


--
-- Name: lead_timeline_events fk_timeline_user; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lead_timeline_events
    ADD CONSTRAINT fk_timeline_user FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: users fk_user_branch; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT fk_user_branch FOREIGN KEY (branch_id) REFERENCES public.branches(id) ON DELETE SET NULL;


--
-- Name: users fk_user_org; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT fk_user_org FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON DELETE CASCADE;


--
-- Name: users fk_user_permission_template; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT fk_user_permission_template FOREIGN KEY (permission_template_id) REFERENCES public.permission_templates(id) ON DELETE SET NULL;


--
-- Name: whatsapp_conversation_states fk_whatsapp_conv_state_branch; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.whatsapp_conversation_states
    ADD CONSTRAINT fk_whatsapp_conv_state_branch FOREIGN KEY (branch_id) REFERENCES public.branches(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: whatsapp_conversation_states fk_whatsapp_conv_state_org; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.whatsapp_conversation_states
    ADD CONSTRAINT fk_whatsapp_conv_state_org FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: whatsapp_messages fk_whatsapp_message_branch; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.whatsapp_messages
    ADD CONSTRAINT fk_whatsapp_message_branch FOREIGN KEY (branch_id) REFERENCES public.branches(id) ON DELETE CASCADE;


--
-- Name: whatsapp_opt_outs fk_whatsapp_opt_out_org; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.whatsapp_opt_outs
    ADD CONSTRAINT fk_whatsapp_opt_out_org FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: whatsapp_templates fk_whatsapp_template_branch; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.whatsapp_templates
    ADD CONSTRAINT fk_whatsapp_template_branch FOREIGN KEY (branch_id) REFERENCES public.branches(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: whatsapp_templates fk_whatsapp_template_org; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.whatsapp_templates
    ADD CONSTRAINT fk_whatsapp_template_org FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: integrations integrations_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.integrations
    ADD CONSTRAINT integrations_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: integrations integrations_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.integrations
    ADD CONSTRAINT integrations_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: lead_audit_logs lead_audit_logs_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lead_audit_logs
    ADD CONSTRAINT lead_audit_logs_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: lead_audit_logs lead_audit_logs_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lead_audit_logs
    ADD CONSTRAINT lead_audit_logs_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: lead_audit_logs lead_audit_logs_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lead_audit_logs
    ADD CONSTRAINT lead_audit_logs_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: lead_occurrences lead_occurrences_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lead_occurrences
    ADD CONSTRAINT lead_occurrences_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: lead_occurrences lead_occurrences_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lead_occurrences
    ADD CONSTRAINT lead_occurrences_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: lead_occurrences lead_occurrences_primary_lead_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lead_occurrences
    ADD CONSTRAINT lead_occurrences_primary_lead_id_fkey FOREIGN KEY (primary_lead_id) REFERENCES public.leads(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: lead_occurrences lead_occurrences_submitted_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lead_occurrences
    ADD CONSTRAINT lead_occurrences_submitted_by_fkey FOREIGN KEY (submitted_by) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: lead_sources lead_sources_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lead_sources
    ADD CONSTRAINT lead_sources_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: leads leads_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.leads
    ADD CONSTRAINT leads_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.branches(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: leads leads_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.leads
    ADD CONSTRAINT leads_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: leads leads_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.leads
    ADD CONSTRAINT leads_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: webhook_logs webhook_logs_integration_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.webhook_logs
    ADD CONSTRAINT webhook_logs_integration_id_fkey FOREIGN KEY (integration_id) REFERENCES public.integrations(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: webhook_logs webhook_logs_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.webhook_logs
    ADD CONSTRAINT webhook_logs_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: whatsapp_automation_conditions whatsapp_automation_conditions_automation_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.whatsapp_automation_conditions
    ADD CONSTRAINT whatsapp_automation_conditions_automation_id_fkey FOREIGN KEY (automation_id) REFERENCES public.whatsapp_automations(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: whatsapp_automation_executions whatsapp_automation_executions_automation_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.whatsapp_automation_executions
    ADD CONSTRAINT whatsapp_automation_executions_automation_id_fkey FOREIGN KEY (automation_id) REFERENCES public.whatsapp_automations(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: whatsapp_automation_logs whatsapp_automation_logs_automation_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.whatsapp_automation_logs
    ADD CONSTRAINT whatsapp_automation_logs_automation_id_fkey FOREIGN KEY (automation_id) REFERENCES public.whatsapp_automations(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: whatsapp_scheduled_messages whatsapp_scheduled_messages_automation_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.whatsapp_scheduled_messages
    ADD CONSTRAINT whatsapp_scheduled_messages_automation_id_fkey FOREIGN KEY (automation_id) REFERENCES public.whatsapp_automations(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: whatsapp_scheduled_messages whatsapp_scheduled_messages_execution_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.whatsapp_scheduled_messages
    ADD CONSTRAINT whatsapp_scheduled_messages_execution_id_fkey FOREIGN KEY (execution_id) REFERENCES public.whatsapp_automation_executions(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- PostgreSQL database dump complete
--

\unrestrict JW7WczuCAQRWS6FahOoQaQDHQiLhiVKPXPnvZrD5hwnuPqRFNWAaRZcpZVDdDlm

