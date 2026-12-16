--
-- PostgreSQL database dump
--

\restrict czUicAiXOPQ9IzziS4GihMhrmqxTexyHE9fMtERgrRsnAFjcLlpF1rzC326MyEH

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

ALTER TABLE IF EXISTS ONLY public.users DROP CONSTRAINT IF EXISTS fk_user_permission_template;
ALTER TABLE IF EXISTS ONLY public.users DROP CONSTRAINT IF EXISTS fk_user_org;
ALTER TABLE IF EXISTS ONLY public.users DROP CONSTRAINT IF EXISTS fk_user_branch;
ALTER TABLE IF EXISTS ONLY public.user_sessions DROP CONSTRAINT IF EXISTS fk_session_user;
ALTER TABLE IF EXISTS ONLY public.permissions DROP CONSTRAINT IF EXISTS fk_permission_module;
ALTER TABLE IF EXISTS ONLY public.user_documents DROP CONSTRAINT IF EXISTS fk_document_user;
ALTER TABLE IF EXISTS ONLY public.branches DROP CONSTRAINT IF EXISTS fk_branch_org;
ALTER TABLE IF EXISTS ONLY public.user_activity_logs DROP CONSTRAINT IF EXISTS fk_activity_user;
DROP INDEX IF EXISTS public.users_employee_code_key;
DROP INDEX IF EXISTS public.users_email_key;
DROP INDEX IF EXISTS public.system_modules_name_key;
DROP INDEX IF EXISTS public.permissions_action_key_key;
DROP INDEX IF EXISTS public.permission_templates_name_key;
DROP INDEX IF EXISTS public.organizations_organization_code_key;
DROP INDEX IF EXISTS public.idx_user_status;
DROP INDEX IF EXISTS public.idx_user_perm_template;
DROP INDEX IF EXISTS public.idx_user_org;
DROP INDEX IF EXISTS public.idx_user_branch;
DROP INDEX IF EXISTS public.idx_session_user;
DROP INDEX IF EXISTS public.idx_permission_template_status;
DROP INDEX IF EXISTS public.idx_permission_status;
DROP INDEX IF EXISTS public.idx_permission_module;
DROP INDEX IF EXISTS public.idx_document_user;
DROP INDEX IF EXISTS public.idx_branch_status;
DROP INDEX IF EXISTS public.idx_branch_org;
DROP INDEX IF EXISTS public.idx_activity_user;
ALTER TABLE IF EXISTS ONLY public.users DROP CONSTRAINT IF EXISTS users_pkey;
ALTER TABLE IF EXISTS ONLY public.user_sessions DROP CONSTRAINT IF EXISTS user_sessions_pkey;
ALTER TABLE IF EXISTS ONLY public.user_documents DROP CONSTRAINT IF EXISTS user_documents_pkey;
ALTER TABLE IF EXISTS ONLY public.user_activity_logs DROP CONSTRAINT IF EXISTS user_activity_logs_pkey;
ALTER TABLE IF EXISTS ONLY public.system_modules DROP CONSTRAINT IF EXISTS system_modules_pkey;
ALTER TABLE IF EXISTS ONLY public.permissions DROP CONSTRAINT IF EXISTS permissions_pkey;
ALTER TABLE IF EXISTS ONLY public.permission_templates DROP CONSTRAINT IF EXISTS permission_templates_pkey;
ALTER TABLE IF EXISTS ONLY public.organizations DROP CONSTRAINT IF EXISTS organizations_pkey;
ALTER TABLE IF EXISTS ONLY public.branches DROP CONSTRAINT IF EXISTS branches_pkey;
ALTER TABLE IF EXISTS ONLY public._prisma_migrations DROP CONSTRAINT IF EXISTS _prisma_migrations_pkey;
DROP TABLE IF EXISTS public.users;
DROP TABLE IF EXISTS public.user_sessions;
DROP TABLE IF EXISTS public.user_documents;
DROP TABLE IF EXISTS public.user_activity_logs;
DROP TABLE IF EXISTS public.system_modules;
DROP TABLE IF EXISTS public.permissions;
DROP TABLE IF EXISTS public.permission_templates;
DROP TABLE IF EXISTS public.organizations;
DROP TABLE IF EXISTS public.branches;
DROP TABLE IF EXISTS public._prisma_migrations;
DROP TYPE IF EXISTS public."StatusEnum";
--
-- Name: StatusEnum; Type: TYPE; Schema: public; Owner: postgres
--

CREATE TYPE public."StatusEnum" AS ENUM (
    'ACTIVE',
    'INACTIVE',
    'DELETED'
);


ALTER TYPE public."StatusEnum" OWNER TO postgres;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: _prisma_migrations; Type: TABLE; Schema: public; Owner: postgres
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


ALTER TABLE public._prisma_migrations OWNER TO postgres;

--
-- Name: branches; Type: TABLE; Schema: public; Owner: postgres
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
    type character varying(50),
    website character varying(255),
    weekly_holidays character varying(50)[],
    working_hours character varying(100),
    settings jsonb
);


ALTER TABLE public.branches OWNER TO postgres;

--
-- Name: organizations; Type: TABLE; Schema: public; Owner: postgres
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
    logo character varying(255),
    timezone character varying(100),
    status public."StatusEnum" DEFAULT 'ACTIVE'::public."StatusEnum" NOT NULL,
    created_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    deleted_at timestamp(6) without time zone
);


ALTER TABLE public.organizations OWNER TO postgres;

--
-- Name: permission_templates; Type: TABLE; Schema: public; Owner: postgres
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


ALTER TABLE public.permission_templates OWNER TO postgres;

--
-- Name: permissions; Type: TABLE; Schema: public; Owner: postgres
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


ALTER TABLE public.permissions OWNER TO postgres;

--
-- Name: system_modules; Type: TABLE; Schema: public; Owner: postgres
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


ALTER TABLE public.system_modules OWNER TO postgres;

--
-- Name: user_activity_logs; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.user_activity_logs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    action character varying(150) NOT NULL,
    details text NOT NULL,
    ip_address character varying(50) NOT NULL,
    created_at timestamp(6) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.user_activity_logs OWNER TO postgres;

--
-- Name: user_documents; Type: TABLE; Schema: public; Owner: postgres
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


ALTER TABLE public.user_documents OWNER TO postgres;

--
-- Name: user_sessions; Type: TABLE; Schema: public; Owner: postgres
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


ALTER TABLE public.user_sessions OWNER TO postgres;

--
-- Name: users; Type: TABLE; Schema: public; Owner: postgres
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
    permission_template_id uuid
);


ALTER TABLE public.users OWNER TO postgres;

--
-- Data for Name: _prisma_migrations; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public._prisma_migrations (id, checksum, finished_at, migration_name, logs, rolled_back_at, started_at, applied_steps_count) FROM stdin;
2cecff25-908d-47c2-ba4f-109239db6404	5bae8659abd0fa4e33142a7dac00ed6016ff48f7328c438ce5873c09af1b048e	2026-07-17 10:23:09.784968+05:30	20260717045309_init	\N	\N	2026-07-17 10:23:09.73923+05:30	1
c0010856-3d1c-4379-8a21-7cb91dafbd54	b552040189ba70549c9f0addf4f74defdcae46af3444b38c2cbd8ab4817da9b0	2026-07-17 11:23:41.825804+05:30	20260717055341_add_user	\N	\N	2026-07-17 11:23:41.788178+05:30	1
616c10bf-aa77-4b93-b5b1-b42a2b5edce2	b544308898885e12da061215ce2ce5276e59b3f315ae72d4af1443206c1f4607	2026-07-17 12:37:11.609605+05:30	20260717070711_add_missing_branch_fields	\N	\N	2026-07-17 12:37:11.5933+05:30	1
3922ed16-e818-4192-a880-738315d43b9b	6a96b056a60baab5a80d69628a203a6541f620d5cf4658c614b99dbd044f05fb	2026-07-17 13:14:43.505277+05:30	20260717074443_add_branch_settings_json	\N	\N	2026-07-17 13:14:43.487757+05:30	1
\.


--
-- Data for Name: branches; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.branches (id, organization_id, branch_code, branch_name, email, mobile, address_line1, address_line2, city, state, country, pincode, latitude, longitude, manager_name, manager_mobile, created_at, updated_at, deleted_at, created_by, updated_by, status, alternate_mobile, courses_offered, district, google_map_url, manager_email, type, website, weekly_holidays, working_hours, settings) FROM stdin;
55d767b7-cc84-4222-a0d9-10e63dfb850e	d3b07384-d113-4959-a5d2-fc39f7cf7f86	BRANCH10	V-TECH SOLUTIONS	info@vtechsolutions.in	+91 98450 99887	IT Park Block B, Rajajinagar	\N	tumkur	Karnataka	India	560010	\N	\N	Branch Admin	+91 98450 99887	2026-08-04 13:46:44.061	2026-08-06 05:35:14.941	\N	\N	\N	ACTIVE	\N	{"Data Science","Full Stack Web Dev","AI & ML Certifications"}	Bangalore Urban	\N	info@vtechsolutions.in	Learning Center	\N	{Sunday}	08:30 AM - 06:30 PM	\N
5ef73fc7-4c86-497a-a1db-e0b3574ec6c6	d3b07384-d113-4959-a5d2-fc39f7cf7f86	BRANCH20	VVFGC	demoq@example.com	8150842208	165/1 Mysore house shanthi Nagar	hfhf	Tumkur	Karnataka	India	572102	\N	\N	Not Assigned	8150842208	2026-07-18 05:58:50.349	2026-08-06 05:35:27.014	\N	\N	\N	ACTIVE	9874563210	{MBA}	\N	\N	demoq@example.com	Sub-Branch	vidyavahini.org	{Tuesday,Saturday}	09:00 AM - 06:00 PM	\N
\.


--
-- Data for Name: organizations; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.organizations (id, organization_name, organization_code, email, phone, website, address, city, state, country, pincode, gst_number, logo, timezone, status, created_at, updated_at, deleted_at) FROM stdin;
d3b07384-d113-4959-a5d2-fc39f7cf7f86	VIDYAVAHINI GROUP	VTECH01	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	ACTIVE	2026-07-17 05:42:57.778	2026-08-04 10:15:43.706	\N
\.


--
-- Data for Name: permission_templates; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.permission_templates (id, name, description, color, status, total_modules, users_assigned, created_by, modules, created_at, updated_at, deleted_at) FROM stdin;
225ee1ee-02be-4e92-8401-03efa593a9cf	Telecaller	Manage leads, follow-ups and calls only	#0EA5E9	ACTIVE	3	15	Super Admin	[{"module": "Dashboard", "subText": "Dashboard access and overview permissions", "permissions": {"view": true, "export": false}, "allowedActions": ["view", "export"]}, {"module": "Leads", "subText": "Lead management and assignment parameters", "permissions": {"edit": true, "view": true, "assign": false, "create": true, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "assign", "export"]}, {"module": "Follow-ups", "subText": "Follow-up management and log tracking", "permissions": {"edit": true, "view": true, "create": true, "delete": false}, "allowedActions": ["view", "create", "edit", "delete"]}]	2026-07-23 04:24:33.437	2026-07-23 04:24:33.437	\N
2e35ad37-7e80-4078-a698-c7a6f2f52235	aethgehete		#635BFF	DELETED	5	0	Super Admin	[{"module": "Counseling", "subText": "Counseling & sessions schedule controls", "permissions": {"view": true}, "allowedActions": ["view"]}, {"module": "Dashboard", "subText": "Dashboard access and overview permissions", "permissions": {"edit": true, "view": true, "export": true}, "allowedActions": ["view", "edit", "export"]}, {"module": "finance", "subText": "finance access and operational parameters", "permissions": {"view": true}, "allowedActions": ["view"]}, {"module": "Follow-ups", "subText": "Follow-up management and log tracking", "permissions": {"view": true, "create": true}, "allowedActions": ["view", "create"]}, {"module": "Leads", "subText": "Lead management and assignment parameters", "permissions": {"edit": true, "view": true, "create": true, "delete": true}, "allowedActions": ["view", "create", "edit", "delete"]}]	2026-07-25 06:47:50.864	2026-07-25 06:49:39.993	2026-07-25 06:49:39.951
a87020b8-7147-49ef-bb3e-3e7f6dda1696	cb		#635BFF	DELETED	5	0	Super Admin	[{"module": "Counseling", "subText": "Counseling & sessions schedule controls", "permissions": {"view": true}, "allowedActions": ["view"]}, {"module": "Dashboard", "subText": "Dashboard access and overview permissions", "permissions": {"edit": false, "view": true, "export": false}, "allowedActions": ["view", "edit", "export"]}, {"module": "finance", "subText": "finance access and operational parameters", "permissions": {"view": true}, "allowedActions": ["view"]}, {"module": "Follow-ups", "subText": "Follow-up management and log tracking", "permissions": {"view": true, "create": false}, "allowedActions": ["view", "create"]}, {"module": "Leads", "subText": "Lead management and assignment parameters", "permissions": {"edit": false, "view": true, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete"]}]	2026-07-25 04:44:15.236	2026-07-25 06:49:43.42	2026-07-25 06:49:43.418
244242a9-9e35-4938-a7ed-865209b1a091	Branch Admin	Full branch operations — all modules with complete access	#635BFF	ACTIVE	5	8	Super Admin	[{"module": "Counseling", "subText": "Counseling & sessions schedule controls", "permissions": {"view": true}, "allowedActions": ["view"]}, {"module": "Dashboard", "subText": "Dashboard access and overview permissions", "permissions": {"edit": true, "view": true, "export": true}, "allowedActions": ["view", "edit", "export"]}, {"module": "finance", "subText": "finance access and operational parameters", "permissions": {"view": true}, "allowedActions": ["view"]}, {"module": "Follow-ups", "subText": "Follow-up management and log tracking", "permissions": {"view": true, "create": true}, "allowedActions": ["view", "create"]}, {"module": "Leads", "subText": "Lead management and assignment parameters", "permissions": {"edit": true, "view": true, "create": true, "delete": true}, "allowedActions": ["view", "create", "edit", "delete"]}]	2026-07-23 04:24:33.43	2026-07-25 06:51:14.669	\N
1852cabb-54e0-4e7b-8433-73763a61a693	sfgxj	dzsdfgsfg	#635BFF	DELETED	4	0	Super Admin	[{"module": "Dashboard", "subText": "Dashboard access and overview permissions", "permissions": {"edit": true, "view": true, "export": true}, "allowedActions": ["view", "edit", "export"]}, {"module": "Leads", "subText": "Lead management and assignment parameters", "permissions": {"edit": true, "view": true, "create": true, "delete": true}, "allowedActions": ["view", "create", "edit", "delete"]}, {"module": "Follow-ups", "subText": "Follow-up management and log tracking", "permissions": {"view": true, "create": true}, "allowedActions": ["view", "create"]}, {"module": "Counseling", "subText": "Counseling & sessions schedule controls", "permissions": {"view": true}, "allowedActions": ["view"]}, {"module": "Meetings", "subText": "Campus visits & demos", "permissions": {"edit": false, "view": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete"]}, {"module": "Admissions", "subText": "Application & enrollment", "permissions": {"edit": false, "view": false, "create": false, "export": false, "approve": false}, "allowedActions": ["view", "create", "edit", "approve", "export"]}, {"module": "Students", "subText": "Enrolled student records", "permissions": {"edit": false, "view": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "export"]}, {"module": "finance", "subText": "finance access and operational parameters", "permissions": {"view": false}, "allowedActions": ["view"]}, {"module": "Documents", "subText": "Uploaded files & certificates", "permissions": {"view": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "delete", "export"]}, {"module": "Communication", "subText": "SMS, Email & WhatsApp logs", "permissions": {"view": false, "assign": false, "create": false, "export": false}, "allowedActions": ["view", "create", "assign", "export"]}, {"module": "Tasks & Calendar", "subText": "Schedule & task tracking", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete", "assign"]}, {"module": "Reports", "subText": "Analytics & reporting", "permissions": {"view": false, "print": false, "export": false}, "allowedActions": ["view", "export", "print"]}, {"module": "User Management", "subText": "Staff & role management", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete", "assign"]}, {"module": "Roles & Permissions", "subText": "Templates & matrix configuration", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false, "approve": false}, "allowedActions": ["view", "create", "edit", "delete", "assign", "approve"]}, {"module": "Academic Masters", "subText": "Programs, specializations & courses", "permissions": {"edit": false, "view": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "export"]}, {"module": "Branch Settings", "subText": "Branch & system configuration", "permissions": {"edit": false, "view": false}, "allowedActions": ["view", "edit"]}]	2026-07-31 05:04:18.011	2026-08-03 17:42:15.191	2026-08-03 17:42:15.19
c554fa5c-89cb-43b3-a48f-6d8b7e145bf2	Counselor	Counseling, meetings & lead conversion access	#10B981	ACTIVE	3	10	Super Admin	[{"module": "Dashboard", "subText": "Dashboard access and overview permissions", "permissions": {"edit": true, "view": true, "export": true}, "allowedActions": ["view", "edit", "export"]}, {"module": "WhatsApp", "subText": "Official WhatsApp messaging & templates", "permissions": {"view": false, "assign": false, "create": false, "export": false}, "allowedActions": ["view", "create", "assign", "export"]}, {"module": "Leads", "subText": "Lead management and assignment parameters", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "assign", "export"]}, {"module": "Follow-ups", "subText": "Follow-up management and log tracking", "permissions": {"edit": true, "view": true, "create": true, "delete": true}, "allowedActions": ["view", "create", "edit", "delete"]}, {"module": "Counseling", "subText": "Counseling & sessions schedule controls", "permissions": {"edit": true, "view": true, "assign": true, "create": true}, "allowedActions": ["view", "create", "edit", "assign"]}, {"module": "Admissions", "subText": "Student application and enrollment portal", "permissions": {"edit": false, "view": false, "create": false, "export": false, "approve": false}, "allowedActions": ["view", "create", "edit", "approve", "export"]}, {"module": "Students", "subText": "Enrolled student directory and profile management", "permissions": {"edit": false, "view": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "export"]}, {"module": "Finance", "subText": "Fee payments, ledger & transaction records", "permissions": {"print": false, "export": false, "approve": false}, "allowedActions": ["approve", "export", "print"]}, {"module": "Documents", "subText": "Uploaded student certificates & files", "permissions": {"view": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "delete", "export"]}, {"module": "Communication", "subText": "SMS, Email & WhatsApp messaging logs", "permissions": {"view": false, "assign": false, "create": false, "export": false}, "allowedActions": ["view", "create", "assign", "export"]}, {"module": "Tasks & Calendar", "subText": "Staff schedule, reminders & task tracking", "permissions": {"edit": false, "view": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete"]}, {"module": "Meetings", "subText": "Campus visits and demo schedules", "permissions": {"edit": false, "view": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete"]}, {"module": "Reports", "subText": "Performance analytics & exportable reports", "permissions": {"view": false, "print": false, "export": false}, "allowedActions": ["view", "export", "print"]}, {"module": "User Management", "subText": "Staff accounts & access rights control", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete", "assign"]}, {"module": "Roles & Permissions", "subText": "Permission template matrix & access configuration", "permissions": {"edit": false, "view": false, "create": false, "delete": false, "approve": false}, "allowedActions": ["view", "create", "edit", "delete", "approve"]}, {"module": "Academic Masters", "subText": "Programs, specializations, and course offerings", "permissions": {"edit": false, "view": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "export"]}, {"module": "Branch Settings", "subText": "Branch profile & system configuration parameters", "permissions": {"edit": false, "view": false}, "allowedActions": ["view", "edit"]}]	2026-07-23 04:24:33.439	2026-08-05 18:39:24.071	\N
a5cc84c7-42e2-4320-9b1a-f46ab7f9f8b5	Admission Executive	Admissions, students & documents management	#F59E0B	ACTIVE	6	0	Super Admin	[{"module": "Dashboard", "subText": "Dashboard access and overview permissions", "permissions": {"edit": true, "view": true, "export": true}, "allowedActions": ["view", "edit", "export"]}, {"module": "WhatsApp", "subText": "Official WhatsApp messaging & templates", "permissions": {"view": false, "assign": false, "create": false, "export": false}, "allowedActions": ["view", "create", "assign", "export"]}, {"module": "Leads", "subText": "Lead management and assignment parameters", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "assign", "export"]}, {"module": "Follow-ups", "subText": "Follow-up management and log tracking", "permissions": {"edit": false, "view": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete"]}, {"module": "Counseling", "subText": "Counseling & sessions schedule controls", "permissions": {"edit": false, "view": false, "assign": false, "create": false}, "allowedActions": ["view", "create", "edit", "assign"]}, {"module": "Admissions", "subText": "Student application and enrollment portal", "permissions": {"edit": true, "view": true, "create": true, "export": true, "approve": false}, "allowedActions": ["view", "create", "edit", "approve", "export"]}, {"module": "Students", "subText": "Enrolled student directory and profile management", "permissions": {"edit": true, "view": true, "create": true, "delete": false, "export": true}, "allowedActions": ["view", "create", "edit", "delete", "export"]}, {"module": "Finance", "subText": "Fee payments, ledger & transaction records", "permissions": {"print": true, "export": true, "approve": true}, "allowedActions": ["approve", "export", "print"]}, {"module": "Documents", "subText": "Uploaded student certificates & files", "permissions": {"view": true, "create": true, "delete": false, "export": true}, "allowedActions": ["view", "create", "delete", "export"]}, {"module": "Communication", "subText": "SMS, Email & WhatsApp messaging logs", "permissions": {"view": false, "assign": false, "create": false, "export": false}, "allowedActions": ["view", "create", "assign", "export"]}, {"module": "Tasks & Calendar", "subText": "Staff schedule, reminders & task tracking", "permissions": {"edit": false, "view": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete"]}, {"module": "Meetings", "subText": "Campus visits and demo schedules", "permissions": {"edit": false, "view": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete"]}, {"module": "Reports", "subText": "Performance analytics & exportable reports", "permissions": {"view": true, "print": true, "export": true}, "allowedActions": ["view", "export", "print"]}, {"module": "User Management", "subText": "Staff accounts & access rights control", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete", "assign"]}, {"module": "Roles & Permissions", "subText": "Permission template matrix & access configuration", "permissions": {"edit": false, "view": false, "create": false, "delete": false, "approve": false}, "allowedActions": ["view", "create", "edit", "delete", "approve"]}, {"module": "Academic Masters", "subText": "Programs, specializations, and course offerings", "permissions": {"edit": false, "view": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "export"]}, {"module": "Branch Settings", "subText": "Branch profile & system configuration parameters", "permissions": {"edit": false, "view": false}, "allowedActions": ["view", "edit"]}]	2026-08-04 14:41:11.869	2026-08-04 14:41:11.869	\N
bc4a9e98-54b7-4aaf-a4c0-0aa6fea45932	Finance Officer	Fee collection, approvals and financial reports	#EF4444	ACTIVE	4	0	Super Admin	[{"module": "Dashboard", "subText": "Dashboard access and overview permissions", "permissions": {"edit": false, "view": true, "export": false}, "allowedActions": ["view", "edit", "export"]}, {"module": "WhatsApp", "subText": "Official WhatsApp messaging & templates", "permissions": {"view": false, "assign": false, "create": false, "export": false}, "allowedActions": ["view", "create", "assign", "export"]}, {"module": "Leads", "subText": "Lead management and assignment parameters", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "assign", "export"]}, {"module": "Follow-ups", "subText": "Follow-up management and log tracking", "permissions": {"edit": false, "view": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete"]}, {"module": "Counseling", "subText": "Counseling & sessions schedule controls", "permissions": {"edit": false, "view": false, "assign": false, "create": false}, "allowedActions": ["view", "create", "edit", "assign"]}, {"module": "Admissions", "subText": "Student application and enrollment portal", "permissions": {"edit": false, "view": false, "create": false, "export": false, "approve": false}, "allowedActions": ["view", "create", "edit", "approve", "export"]}, {"module": "Students", "subText": "Enrolled student directory and profile management", "permissions": {"edit": true, "view": true, "create": true, "delete": true, "export": true}, "allowedActions": ["view", "create", "edit", "delete", "export"]}, {"module": "Finance", "subText": "Fee payments, ledger & transaction records", "permissions": {"print": true, "export": true, "approve": true}, "allowedActions": ["approve", "export", "print"]}, {"module": "Documents", "subText": "Uploaded student certificates & files", "permissions": {"view": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "delete", "export"]}, {"module": "Communication", "subText": "SMS, Email & WhatsApp messaging logs", "permissions": {"view": false, "assign": false, "create": false, "export": false}, "allowedActions": ["view", "create", "assign", "export"]}, {"module": "Tasks & Calendar", "subText": "Staff schedule, reminders & task tracking", "permissions": {"edit": false, "view": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete"]}, {"module": "Meetings", "subText": "Campus visits and demo schedules", "permissions": {"edit": false, "view": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete"]}, {"module": "Reports", "subText": "Performance analytics & exportable reports", "permissions": {"view": true, "print": true, "export": true}, "allowedActions": ["view", "export", "print"]}, {"module": "User Management", "subText": "Staff accounts & access rights control", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete", "assign"]}, {"module": "Roles & Permissions", "subText": "Permission template matrix & access configuration", "permissions": {"edit": false, "view": false, "create": false, "delete": false, "approve": false}, "allowedActions": ["view", "create", "edit", "delete", "approve"]}, {"module": "Academic Masters", "subText": "Programs, specializations, and course offerings", "permissions": {"edit": false, "view": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "export"]}, {"module": "Branch Settings", "subText": "Branch profile & system configuration parameters", "permissions": {"edit": false, "view": false}, "allowedActions": ["view", "edit"]}]	2026-08-04 14:42:12.642	2026-08-04 14:42:12.642	\N
8f407430-9d14-4e95-8108-ac21a489bbdf	Accountant	finance complete access	#635BFF	ACTIVE	5	0	Super Admin	[{"module": "Dashboard", "subText": "Dashboard access and overview permissions", "permissions": {"edit": false, "view": true, "export": false}, "allowedActions": ["view", "edit", "export"]}, {"module": "WhatsApp", "subText": "Official WhatsApp messaging & templates", "permissions": {"view": true, "assign": true, "create": true, "export": true}, "allowedActions": ["view", "create", "assign", "export"]}, {"module": "Leads", "subText": "Lead management and assignment parameters", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "assign", "export"]}, {"module": "Follow-ups", "subText": "Follow-up management and log tracking", "permissions": {"edit": false, "view": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete"]}, {"module": "Counseling", "subText": "Counseling & sessions schedule controls", "permissions": {"edit": false, "view": false, "assign": false, "create": false}, "allowedActions": ["view", "create", "edit", "assign"]}, {"module": "Admissions", "subText": "Student application and enrollment portal", "permissions": {"edit": false, "view": false, "create": false, "export": false, "approve": false}, "allowedActions": ["view", "create", "edit", "approve", "export"]}, {"module": "Students", "subText": "Enrolled student directory and profile management", "permissions": {"edit": true, "view": true, "create": true, "delete": true, "export": true}, "allowedActions": ["view", "create", "edit", "delete", "export"]}, {"module": "Finance", "subText": "Fee payments, ledger & transaction records", "permissions": {"print": true, "export": true, "approve": true}, "allowedActions": ["approve", "export", "print"]}, {"module": "Documents", "subText": "Uploaded student certificates & files", "permissions": {"view": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "delete", "export"]}, {"module": "Communication", "subText": "SMS, Email & WhatsApp messaging logs", "permissions": {"view": false, "assign": false, "create": false, "export": false}, "allowedActions": ["view", "create", "assign", "export"]}, {"module": "Tasks & Calendar", "subText": "Staff schedule, reminders & task tracking", "permissions": {"edit": false, "view": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete"]}, {"module": "Meetings", "subText": "Campus visits and demo schedules", "permissions": {"edit": false, "view": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete"]}, {"module": "Reports", "subText": "Performance analytics & exportable reports", "permissions": {"view": true, "print": true, "export": true}, "allowedActions": ["view", "export", "print"]}, {"module": "User Management", "subText": "Staff accounts & access rights control", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete", "assign"]}, {"module": "Roles & Permissions", "subText": "Permission template matrix & access configuration", "permissions": {"edit": false, "view": false, "create": false, "delete": false, "approve": false}, "allowedActions": ["view", "create", "edit", "delete", "approve"]}, {"module": "Academic Masters", "subText": "Programs, specializations, and course offerings", "permissions": {"edit": false, "view": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "export"]}, {"module": "Branch Settings", "subText": "Branch profile & system configuration parameters", "permissions": {"edit": false, "view": false}, "allowedActions": ["view", "edit"]}]	2026-07-25 06:59:07.177	2026-08-04 14:43:16.531	\N
\.


--
-- Data for Name: permissions; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.permissions (id, module_id, name, action_key, description, is_default, status, created_at, updated_at, deleted_at) FROM stdin;
9b7e342f-87b5-4642-bda0-e8f1b007e851	e89e07d7-0886-4245-b7dc-191e7eeea788	View Dashboard	dashboard.view	Allows user to view dashboard	t	ACTIVE	2026-07-23 03:57:47.477	2026-07-23 03:57:47.477	\N
952b5022-d1d9-4862-a01f-e10db9e42792	e89e07d7-0886-4245-b7dc-191e7eeea788	Export Dashboard	dashboard.export	Allows user to export dashboard data	t	ACTIVE	2026-07-23 03:57:47.481	2026-07-23 03:57:47.481	\N
4e63f0bb-d829-498f-bc8e-b5e0cd07d05e	e89e07d7-0886-4245-b7dc-191e7eeea788	Manage Widgets	dashboard.widgets.manage	Allows user to add, remove and customize widgets	f	ACTIVE	2026-07-23 03:57:47.485	2026-07-23 03:57:47.485	\N
bd017ba0-157a-42dd-b7cc-45f8097a66be	e89e07d7-0886-4245-b7dc-191e7eeea788	View Reports Summary	dashboard.reports.view	Allows user to view reports summary on dashboard	t	ACTIVE	2026-07-23 03:57:47.486	2026-07-23 03:57:47.486	\N
ae3d8455-9019-4e1a-b6d1-756f91ffe5ff	4bf0a1bc-4b60-4ef7-8359-966e64ea0357	View Leads	leads.view	Allows user to view list of leads	t	ACTIVE	2026-07-23 03:57:47.491	2026-07-23 03:57:47.491	\N
2ee18b82-06ce-4c18-9bad-6da9de992eaf	4bf0a1bc-4b60-4ef7-8359-966e64ea0357	Create Leads	leads.create	Allows user to create new leads	t	ACTIVE	2026-07-23 03:57:47.491	2026-07-23 03:57:47.491	\N
262fb496-14b1-4421-a820-8c188c965973	4bf0a1bc-4b60-4ef7-8359-966e64ea0357	Edit Leads	leads.edit	Allows user to modify lead details	t	ACTIVE	2026-07-23 03:57:47.492	2026-07-23 03:57:47.492	\N
539f40af-c166-4d62-802f-aa0e1b3a5223	4bf0a1bc-4b60-4ef7-8359-966e64ea0357	Delete Leads	leads.delete	Allows user to delete leads	f	ACTIVE	2026-07-23 03:57:47.493	2026-07-23 03:57:47.493	\N
252f0e59-e07e-43b6-bef5-3ef2a555b42d	c95c76ef-0564-47f6-92db-c333949d4f37	View Follow-ups	followups.view	Allows user to view follow-ups list	t	ACTIVE	2026-07-23 03:57:47.495	2026-07-23 03:57:47.495	\N
b7df6882-97fb-4238-82c3-9902577383cd	c95c76ef-0564-47f6-92db-c333949d4f37	Create Follow-ups	followups.create	Allows user to create new follow-ups	t	ACTIVE	2026-07-23 03:57:47.496	2026-07-23 03:57:47.496	\N
d3b79ed9-095c-48ba-8ef1-f1422410774b	0fe61841-b7ae-4985-a187-7f56b6092958	View Counseling Logs	counseling.view	Allows user to view counseling logs	t	ACTIVE	2026-07-23 03:57:47.498	2026-07-23 03:57:47.498	\N
2d468719-cdfa-4f1c-9d71-d0fc86ef91ba	51acfb50-0839-41be-a315-db7efec83f23	view	finance.view	view the finance	t	ACTIVE	2026-07-23 04:05:23.431	2026-07-23 04:05:23.431	\N
39326049-3a83-4d88-93ef-c8445eba4e96	e89e07d7-0886-4245-b7dc-191e7eeea788	View Notifications	dashboard.notifications.view	Allows user to view notifications	t	DELETED	2026-07-23 03:57:47.483	2026-07-23 04:05:34.192	2026-07-23 04:05:34.184
04b37dcf-a918-42ca-9dd9-8553ecddb385	e89e07d7-0886-4245-b7dc-191e7eeea788	view notification	dashboard.view.notification	notification	t	ACTIVE	2026-07-23 04:05:59.977	2026-07-23 04:05:59.977	\N
5d3800cb-9522-4525-b442-ea5851edf00b	e89e07d7-0886-4245-b7dc-191e7eeea788	Configure Dashboard	dashboard.configure	Allows user to configure dashboard layout	f	DELETED	2026-07-23 03:57:47.487	2026-07-31 04:27:34.019	2026-07-31 04:27:34.014
36abb666-a5b5-4a76-b6b8-d0d0fce8e4cf	a0ba9bc1-59f0-4167-b33f-6a0168fdffcb	View Messages	whatsapp.view	Read incoming and outgoing WhatsApp chats	t	ACTIVE	2026-07-31 17:59:26.888	2026-07-31 17:59:26.888	\N
555c0c1f-8024-4b3c-8976-d6f9a764c18b	a0ba9bc1-59f0-4167-b33f-6a0168fdffcb	Send Message	whatsapp.create	Send chat messages & templates	t	ACTIVE	2026-07-31 17:59:26.892	2026-07-31 17:59:26.892	\N
d9977ada-66c2-4acf-947e-47b883d5027a	a0ba9bc1-59f0-4167-b33f-6a0168fdffcb	Assign Lead Chat	whatsapp.assign	Assign chat conversation to staff	t	ACTIVE	2026-07-31 17:59:26.894	2026-07-31 17:59:26.894	\N
0960fba9-4f4f-4ddc-9e8f-0b44b7eec12f	a0ba9bc1-59f0-4167-b33f-6a0168fdffcb	Export Chat Log	whatsapp.export	Export WhatsApp conversation archives	f	ACTIVE	2026-07-31 17:59:26.895	2026-07-31 17:59:26.895	\N
136c8345-b391-4b85-98ab-826e53235abd	4bf0a1bc-4b60-4ef7-8359-966e64ea0357	Assign Lead	leads.assign	Reassign lead to counselor/telecaller	t	ACTIVE	2026-07-31 17:59:26.901	2026-07-31 17:59:26.901	\N
8a4206a4-b9b3-47dc-95cd-1dbacd35fd07	4bf0a1bc-4b60-4ef7-8359-966e64ea0357	Export Leads	leads.export	Export lead records to CSV/Excel	f	ACTIVE	2026-07-31 17:59:26.903	2026-07-31 17:59:26.903	\N
e9f26fc1-5541-4268-a016-66cbf184b15e	c95c76ef-0564-47f6-92db-c333949d4f37	Log Outcome	followups.edit	Update follow-up call result	t	ACTIVE	2026-07-31 17:59:26.911	2026-07-31 17:59:26.911	\N
52b1ac57-b6d9-46f2-8a3f-86c9d6b30deb	c95c76ef-0564-47f6-92db-c333949d4f37	Delete Scheduled	followups.delete	Remove follow-up schedule	f	ACTIVE	2026-07-31 17:59:26.913	2026-07-31 17:59:26.913	\N
91748a59-f741-4537-963b-e51412ede324	0fe61841-b7ae-4985-a187-7f56b6092958	Schedule Counseling	counseling.create	Book new counseling session	t	ACTIVE	2026-07-31 17:59:26.916	2026-07-31 17:59:26.916	\N
ec1ff168-0a95-4521-874a-ed882233e6c1	0fe61841-b7ae-4985-a187-7f56b6092958	Update Notes	counseling.edit	Add session feedback notes	t	ACTIVE	2026-07-31 17:59:26.918	2026-07-31 17:59:26.918	\N
57ef9328-0444-44b6-8c8b-9c35595483a9	0fe61841-b7ae-4985-a187-7f56b6092958	Assign Counselor	counseling.assign	Assign student to counselor	t	ACTIVE	2026-07-31 17:59:26.919	2026-07-31 17:59:26.919	\N
13c765a4-8b28-40ad-bc45-4519efaaa3b1	c81e62b8-ecc1-438a-bb17-b4156e1970fc	View Meetings	meetings.view	View campus visit schedules	t	ACTIVE	2026-07-31 17:59:26.924	2026-07-31 17:59:26.924	\N
8d3acd89-a2c4-423d-81f4-d3bf3035d6c0	c81e62b8-ecc1-438a-bb17-b4156e1970fc	Book Visit	meetings.create	Schedule campus visit	t	ACTIVE	2026-07-31 17:59:26.925	2026-07-31 17:59:26.925	\N
796d6a99-264c-42dd-96ec-b88d257c663e	c81e62b8-ecc1-438a-bb17-b4156e1970fc	Reschedule	meetings.edit	Modify meeting time & venue	t	ACTIVE	2026-07-31 17:59:26.927	2026-07-31 17:59:26.927	\N
0dec20b6-2462-4112-871c-3225d17158f9	c81e62b8-ecc1-438a-bb17-b4156e1970fc	Cancel Meeting	meetings.delete	Delete meeting booking	f	ACTIVE	2026-07-31 17:59:26.929	2026-07-31 17:59:26.929	\N
5b9da193-8c36-426d-a8b5-76fc9bc179c5	b35a6a2e-6d7a-448e-aa89-28377e23405a	View Applications	admissions.view	Access student applications	t	ACTIVE	2026-07-31 17:59:26.934	2026-07-31 17:59:26.934	\N
c3448746-3ec3-455f-824b-e2e87f7f157d	b35a6a2e-6d7a-448e-aa89-28377e23405a	Convert Admission	admissions.create	Convert lead to admission	t	ACTIVE	2026-07-31 17:59:26.938	2026-07-31 17:59:26.938	\N
320b7480-0d1e-47b4-ba60-57f372b1a60a	b35a6a2e-6d7a-448e-aa89-28377e23405a	Edit Application	admissions.edit	Modify application details	t	ACTIVE	2026-07-31 17:59:26.94	2026-07-31 17:59:26.94	\N
9a0b01cf-d5dd-4b59-bd59-74255fc3947d	b35a6a2e-6d7a-448e-aa89-28377e23405a	Approve Admission	admissions.approve	Approve formal enrollment	t	ACTIVE	2026-07-31 17:59:26.941	2026-07-31 17:59:26.941	\N
8cff17a8-af0b-4e21-aa84-0bfeec4043bb	b35a6a2e-6d7a-448e-aa89-28377e23405a	Export Admissions	admissions.export	Export enrollment register	f	ACTIVE	2026-07-31 17:59:26.943	2026-07-31 17:59:26.943	\N
60682292-bd1c-401b-8027-7e6b1d1f76de	cead4777-9351-4ab5-bb4b-329807470045	View Directory	students.view	Browse student database	t	ACTIVE	2026-07-31 17:59:26.947	2026-07-31 17:59:26.947	\N
17eb9244-08b0-44db-93ab-2b0192f7a89c	cead4777-9351-4ab5-bb4b-329807470045	Register Student	students.create	Register new student record	t	ACTIVE	2026-07-31 17:59:26.948	2026-07-31 17:59:26.948	\N
07df4550-aa42-424f-ad40-af56838f5769	cead4777-9351-4ab5-bb4b-329807470045	Edit Profile	students.edit	Update student details	t	ACTIVE	2026-07-31 17:59:26.95	2026-07-31 17:59:26.95	\N
8a730c61-cc71-415f-8004-00bc5ea4a361	cead4777-9351-4ab5-bb4b-329807470045	Archive Student	students.delete	Remove student profile	f	ACTIVE	2026-07-31 17:59:26.951	2026-07-31 17:59:26.951	\N
794d9ee2-f705-4bf2-8114-1280f18caa57	cead4777-9351-4ab5-bb4b-329807470045	Export Directory	students.export	Export student roster	f	ACTIVE	2026-07-31 17:59:26.952	2026-07-31 17:59:26.952	\N
2ed1b473-ae22-4b16-afa0-d01d0b0e52f7	3e8794fd-bbe0-4595-81c7-7d51d6e78719	Approve Fee Discount	finance.approve	Approve fee concession	t	ACTIVE	2026-07-31 17:59:26.957	2026-07-31 17:59:26.957	\N
939c3719-930f-4046-a8e2-d89ed1c24a57	3e8794fd-bbe0-4595-81c7-7d51d6e78719	Export Transactions	finance.export	Download financial report	f	ACTIVE	2026-07-31 17:59:26.958	2026-07-31 17:59:26.958	\N
9b1734d0-6603-42a9-8bdc-804e2d0546dd	3e8794fd-bbe0-4595-81c7-7d51d6e78719	Print Receipt	finance.print	Print fee receipts & invoices	t	ACTIVE	2026-07-31 17:59:26.959	2026-07-31 17:59:26.959	\N
e5f1d8c6-30f4-4247-9bc8-c214bb16d37a	d4bae551-6a2d-4c15-9a2c-9f319923ab65	View Files	documents.view	View uploaded documents	t	ACTIVE	2026-07-31 17:59:26.963	2026-07-31 17:59:26.963	\N
84d5621b-4ec2-42d4-bf61-8015f88158b5	d4bae551-6a2d-4c15-9a2c-9f319923ab65	Upload Document	documents.create	Attach certificates & files	t	ACTIVE	2026-07-31 17:59:26.964	2026-07-31 17:59:26.964	\N
b53d69b5-f074-40e0-bc71-77dd69f4ca8c	d4bae551-6a2d-4c15-9a2c-9f319923ab65	Delete Document	documents.delete	Delete uploaded file	f	ACTIVE	2026-07-31 17:59:26.965	2026-07-31 17:59:26.965	\N
87e3ef98-0c07-4910-884b-279b71ce1af2	d4bae551-6a2d-4c15-9a2c-9f319923ab65	Download Archive	documents.export	Download document zip	f	ACTIVE	2026-07-31 17:59:26.967	2026-07-31 17:59:26.967	\N
2cdc02a5-200c-4f5a-bf13-ee0f4f6980a5	a40e0e12-146d-42c4-b31a-4e5619fde77d	View Message Logs	communication.view	Read outgoing communications	t	ACTIVE	2026-07-31 17:59:26.97	2026-07-31 17:59:26.97	\N
cadbf87f-5c01-4280-b582-2bdfea62989d	a40e0e12-146d-42c4-b31a-4e5619fde77d	Send Campaign	communication.create	Dispatch broadcast message	t	ACTIVE	2026-07-31 17:59:26.973	2026-07-31 17:59:26.973	\N
4a64a30a-fcdc-4365-9f9f-51958baa744a	a40e0e12-146d-42c4-b31a-4e5619fde77d	Assign Template	communication.assign	Assign message template	t	ACTIVE	2026-07-31 17:59:26.975	2026-07-31 17:59:26.975	\N
38e964b6-8f63-4978-9ba6-e8256969d4a9	a40e0e12-146d-42c4-b31a-4e5619fde77d	Export Logs	communication.export	Download delivery reports	f	ACTIVE	2026-07-31 17:59:26.976	2026-07-31 17:59:26.976	\N
81e029c1-2a31-498c-828a-e4b13562e255	34381243-79a0-4849-be93-1e251b8d8af8	View Calendar	tasks.view	Access staff calendar	t	ACTIVE	2026-07-31 17:59:26.979	2026-07-31 17:59:26.979	\N
1dc484ab-882c-4bab-bdc6-934e808e3533	34381243-79a0-4849-be93-1e251b8d8af8	Create Task	tasks.create	Assign new reminder/task	t	ACTIVE	2026-07-31 17:59:26.981	2026-07-31 17:59:26.981	\N
b472f7d1-0eb7-4508-89c2-f36435e0a8f5	34381243-79a0-4849-be93-1e251b8d8af8	Update Task	tasks.edit	Change task status	t	ACTIVE	2026-07-31 17:59:26.982	2026-07-31 17:59:26.982	\N
e0077cfe-a3e8-4245-98f0-aba9a41ad599	34381243-79a0-4849-be93-1e251b8d8af8	Delete Task	tasks.delete	Remove completed task	f	ACTIVE	2026-07-31 17:59:26.983	2026-07-31 17:59:26.983	\N
19ef316f-b9f6-4782-a259-85bc9f15f359	5bb267a7-af86-4e34-a5ce-b9d5651c542e	View Reports	reports.view	View executive dashboard reports	t	ACTIVE	2026-07-31 17:59:26.987	2026-07-31 17:59:26.987	\N
f2ee3e0b-9891-474e-89f2-3fcef8ea448c	5bb267a7-af86-4e34-a5ce-b9d5651c542e	Export Excel	reports.export	Export report workbooks	t	ACTIVE	2026-07-31 17:59:26.988	2026-07-31 17:59:26.988	\N
a116cf46-314a-42bb-96f3-baa82d0e0012	5bb267a7-af86-4e34-a5ce-b9d5651c542e	Print PDF	reports.print	Print summary reports	t	ACTIVE	2026-07-31 17:59:26.989	2026-07-31 17:59:26.989	\N
25ac2323-5361-45ba-9b37-1525fd376225	50f06608-a5a7-484f-8669-9c5ddd901232	View Staff List	users.view	Access staff directory	t	ACTIVE	2026-07-31 17:59:26.992	2026-07-31 17:59:26.992	\N
267d13ba-18bc-4a8f-adbe-b9ca961cba81	50f06608-a5a7-484f-8669-9c5ddd901232	Add User	users.create	Create new user credentials	t	ACTIVE	2026-07-31 17:59:26.994	2026-07-31 17:59:26.994	\N
df76f9f9-952e-4521-9ec8-53adec109db3	50f06608-a5a7-484f-8669-9c5ddd901232	Edit User	users.edit	Modify user account details	t	ACTIVE	2026-07-31 17:59:26.995	2026-07-31 17:59:26.995	\N
c00aeb9f-5a19-4b77-bf46-592d38c9774a	50f06608-a5a7-484f-8669-9c5ddd901232	Delete User	users.delete	Deactivate user account	f	ACTIVE	2026-07-31 17:59:26.996	2026-07-31 17:59:26.996	\N
2994ad75-e33c-4b14-8ff8-66fa2d3561dd	50f06608-a5a7-484f-8669-9c5ddd901232	Assign Role	users.assign	Change user role template	t	ACTIVE	2026-07-31 17:59:26.998	2026-07-31 17:59:26.998	\N
01c02d28-867b-46d3-9a57-f61d0865e290	af233eae-e3cf-43dd-ab4c-3c15072e15fc	View Matrix	roles.view	View role permission matrix	t	ACTIVE	2026-07-31 17:59:27.001	2026-07-31 17:59:27.001	\N
325a8d0c-a54d-41a2-8a0f-a98e2c6abfe7	af233eae-e3cf-43dd-ab4c-3c15072e15fc	Create Template	roles.create	Create custom permission template	t	ACTIVE	2026-07-31 17:59:27.003	2026-07-31 17:59:27.003	\N
2e6da7a8-6d19-42a4-a7bc-32dee6863aed	af233eae-e3cf-43dd-ab4c-3c15072e15fc	Edit Matrix	roles.edit	Modify permission checkboxes	t	ACTIVE	2026-07-31 17:59:27.004	2026-07-31 17:59:27.004	\N
6959c5d1-dbb6-461f-b7bf-a1c465816c13	af233eae-e3cf-43dd-ab4c-3c15072e15fc	Delete Template	roles.delete	Delete permission template	f	ACTIVE	2026-07-31 17:59:27.006	2026-07-31 17:59:27.006	\N
74de6ebd-ebe9-4b09-8c1c-135e46a00f98	af233eae-e3cf-43dd-ab4c-3c15072e15fc	Approve Override	roles.approve	Approve custom permission override	t	ACTIVE	2026-07-31 17:59:27.007	2026-07-31 17:59:27.007	\N
8a713e0f-a4b3-4333-852c-39467aba5152	8c7f3279-bcfb-4350-ad00-5e8242fc6176	View Masters	masters.view	View course & program list	t	ACTIVE	2026-07-31 17:59:27.011	2026-07-31 17:59:27.011	\N
7e80836d-a6f3-43bd-ba1f-4ca9aa981abc	8c7f3279-bcfb-4350-ad00-5e8242fc6176	Add Master	masters.create	Add new course/specialization	t	ACTIVE	2026-07-31 17:59:27.012	2026-07-31 17:59:27.012	\N
b55a0489-874c-4836-b723-34c07971b7a6	8c7f3279-bcfb-4350-ad00-5e8242fc6176	Edit Master	masters.edit	Modify program details	t	ACTIVE	2026-07-31 17:59:27.014	2026-07-31 17:59:27.014	\N
2587af85-b668-4767-81b3-5f3605663ecb	8c7f3279-bcfb-4350-ad00-5e8242fc6176	Delete Master	masters.delete	Remove program record	f	ACTIVE	2026-07-31 17:59:27.015	2026-07-31 17:59:27.015	\N
5b80d411-0f43-4a43-91c9-81d1bc44655a	8c7f3279-bcfb-4350-ad00-5e8242fc6176	Export Syllabus	masters.export	Export course directory	f	ACTIVE	2026-07-31 17:59:27.016	2026-07-31 17:59:27.016	\N
7c99f52c-e704-4485-913a-e583d544a9ae	209aada3-c7ec-419f-923d-537e0ce6db02	View Branch Info	settings.view	View branch settings	t	ACTIVE	2026-07-31 17:59:27.019	2026-07-31 17:59:27.019	\N
66046e9e-b452-44c5-ba8c-3c58012a7c7f	209aada3-c7ec-419f-923d-537e0ce6db02	Edit Branch Configuration	settings.edit	Modify branch details	t	ACTIVE	2026-07-31 17:59:27.021	2026-07-31 17:59:27.021	\N
\.


--
-- Data for Name: system_modules; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.system_modules (id, name, sub_text, icon, is_system, status, role_usage, created_at, updated_at, deleted_at) FROM stdin;
e89e07d7-0886-4245-b7dc-191e7eeea788	Dashboard	Dashboard access and overview permissions	LayoutDashboard	t	ACTIVE	0	2026-07-23 03:57:47.446	2026-07-23 03:57:47.446	\N
4bf0a1bc-4b60-4ef7-8359-966e64ea0357	Leads	Lead management and assignment parameters	Target	t	ACTIVE	0	2026-07-23 03:57:47.489	2026-07-23 03:57:47.489	\N
c95c76ef-0564-47f6-92db-c333949d4f37	Follow-ups	Follow-up management and log tracking	MessageSquare	t	ACTIVE	0	2026-07-23 03:57:47.494	2026-07-23 03:57:47.494	\N
0fe61841-b7ae-4985-a187-7f56b6092958	Counseling	Counseling & sessions schedule controls	User	t	ACTIVE	0	2026-07-23 03:57:47.497	2026-07-23 03:57:47.497	\N
51acfb50-0839-41be-a315-db7efec83f23	finance	finance access and operational parameters	\N	f	ACTIVE	0	2026-07-23 04:01:46.377	2026-07-23 04:03:31.459	\N
7f5bd3aa-0809-4cda-ba9d-ded6a8956f77	ABC	chgnjxf access and operational parameters	\N	f	DELETED	0	2026-07-23 04:32:00.759	2026-07-23 04:39:52.894	2026-07-23 04:39:52.892
a0ba9bc1-59f0-4167-b33f-6a0168fdffcb	WhatsApp	Official WhatsApp messaging & templates	MessageSquare	t	ACTIVE	0	2026-07-31 17:59:26.878	2026-07-31 17:59:26.878	\N
c81e62b8-ecc1-438a-bb17-b4156e1970fc	Meetings	Campus visits and demo schedules	Calendar	t	ACTIVE	0	2026-07-31 17:59:26.921	2026-07-31 17:59:26.921	\N
b35a6a2e-6d7a-448e-aa89-28377e23405a	Admissions	Student application and enrollment portal	GraduationCap	t	ACTIVE	0	2026-07-31 17:59:26.931	2026-07-31 17:59:26.931	\N
cead4777-9351-4ab5-bb4b-329807470045	Students	Enrolled student directory and profile management	UsersRound	t	ACTIVE	0	2026-07-31 17:59:26.945	2026-07-31 17:59:26.945	\N
3e8794fd-bbe0-4595-81c7-7d51d6e78719	Finance	Fee payments, ledger & transaction records	CreditCard	t	ACTIVE	0	2026-07-31 17:59:26.954	2026-07-31 17:59:26.954	\N
d4bae551-6a2d-4c15-9a2c-9f319923ab65	Documents	Uploaded student certificates & files	ClipboardList	t	ACTIVE	0	2026-07-31 17:59:26.961	2026-07-31 17:59:26.961	\N
a40e0e12-146d-42c4-b31a-4e5619fde77d	Communication	SMS, Email & WhatsApp messaging logs	MessageSquare	t	ACTIVE	0	2026-07-31 17:59:26.968	2026-07-31 17:59:26.968	\N
34381243-79a0-4849-be93-1e251b8d8af8	Tasks & Calendar	Staff schedule, reminders & task tracking	Calendar	t	ACTIVE	0	2026-07-31 17:59:26.977	2026-07-31 17:59:26.977	\N
5bb267a7-af86-4e34-a5ce-b9d5651c542e	Reports	Performance analytics & exportable reports	ClipboardList	t	ACTIVE	0	2026-07-31 17:59:26.985	2026-07-31 17:59:26.985	\N
50f06608-a5a7-484f-8669-9c5ddd901232	User Management	Staff accounts & access rights control	User	t	ACTIVE	0	2026-07-31 17:59:26.991	2026-07-31 17:59:26.991	\N
af233eae-e3cf-43dd-ab4c-3c15072e15fc	Roles & Permissions	Permission template matrix & access configuration	Shield	t	ACTIVE	0	2026-07-31 17:59:26.999	2026-07-31 17:59:26.999	\N
8c7f3279-bcfb-4350-ad00-5e8242fc6176	Academic Masters	Programs, specializations, and course offerings	GraduationCap	t	ACTIVE	0	2026-07-31 17:59:27.009	2026-07-31 17:59:27.009	\N
209aada3-c7ec-419f-923d-537e0ce6db02	Branch Settings	Branch profile & system configuration parameters	Shield	t	ACTIVE	0	2026-07-31 17:59:27.018	2026-07-31 17:59:27.018	\N
\.


--
-- Data for Name: user_activity_logs; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.user_activity_logs (id, user_id, action, details, ip_address, created_at) FROM stdin;
05fc4739-b77e-4a72-a1e7-aa60809f1882	405bef2b-bb8f-40be-92e0-b5cb2dd25dcb	User Authentication	Successfully logged into the CRM portal	182.72.194.10	2026-07-23 05:42:13.208
f1b05761-e109-4235-9916-4479529a6552	405bef2b-bb8f-40be-92e0-b5cb2dd25dcb	Lead Updated	Updated status of Lead #LD-2026-904 to Interested	182.72.194.10	2026-07-23 01:42:13.208
d0195e6b-2057-4a17-a2da-e62e5158306e	405bef2b-bb8f-40be-92e0-b5cb2dd25dcb	Branch Assigned	Assigned to Bangalore Branch operations team	182.72.194.10	2026-07-20 05:42:13.208
5ca0c865-a014-43f7-914e-02911989cf63	405bef2b-bb8f-40be-92e0-b5cb2dd25dcb	Permission Modified	Updated module access permissions matrix	182.72.194.10	2026-07-16 05:42:13.208
15a559f1-5253-4745-a482-85b32de352b2	0fa5cc28-29c5-4cfb-a086-550d8c65c9a5	User Authentication	Successfully logged into the CRM portal	182.72.194.10	2026-07-23 10:09:42.59
45564d75-12b9-44d9-a545-85ef771b560c	0fa5cc28-29c5-4cfb-a086-550d8c65c9a5	Lead Updated	Updated status of Lead #LD-2026-904 to Interested	182.72.194.10	2026-07-23 06:09:42.59
05bb69a4-4ea3-467d-a74d-91f5b4dfa14e	0fa5cc28-29c5-4cfb-a086-550d8c65c9a5	Branch Assigned	Assigned to Bangalore Branch operations team	182.72.194.10	2026-07-20 10:09:42.59
6be39ef8-4fe1-485c-802e-227dd3a26389	0fa5cc28-29c5-4cfb-a086-550d8c65c9a5	Permission Modified	Updated module access permissions matrix	182.72.194.10	2026-07-16 10:09:42.59
2d90d421-25ff-43f1-b15a-514e6b83a412	c6433de7-e44e-4c7e-85a0-1a27adf5721a	User Authentication	Successfully logged into the CRM portal	182.72.194.10	2026-07-24 03:45:52.98
d298b6e2-f6db-49e4-9969-c56974d0a3f5	c6433de7-e44e-4c7e-85a0-1a27adf5721a	Lead Updated	Updated status of Lead #LD-2026-904 to Interested	182.72.194.10	2026-07-23 23:45:52.98
aa6db39c-d5a2-46c0-a2d0-cf8d0224501d	c6433de7-e44e-4c7e-85a0-1a27adf5721a	Branch Assigned	Assigned to Bangalore Branch operations team	182.72.194.10	2026-07-21 03:45:52.98
19eade88-875c-4022-a6d9-baac1aa72142	c6433de7-e44e-4c7e-85a0-1a27adf5721a	Permission Modified	Updated module access permissions matrix	182.72.194.10	2026-07-17 03:45:52.98
85fd5594-c073-476a-b206-2d91414cf11b	fad31767-d111-4750-bd39-a5e4dd6bbaaa	User Authentication	Successfully logged into the CRM portal	182.72.194.10	2026-07-24 10:15:44.457
1b911e57-be57-4f7d-97a3-a07d48821abb	fad31767-d111-4750-bd39-a5e4dd6bbaaa	Lead Updated	Updated status of Lead #LD-2026-904 to Interested	182.72.194.10	2026-07-24 06:15:44.457
8b2bf3e1-28b0-4cf0-8140-736f04f5fb9b	fad31767-d111-4750-bd39-a5e4dd6bbaaa	Branch Assigned	Assigned to Bangalore Branch operations team	182.72.194.10	2026-07-21 10:15:44.457
c138bdef-50d1-415d-a5af-bda9f90d3337	fad31767-d111-4750-bd39-a5e4dd6bbaaa	Permission Modified	Updated module access permissions matrix	182.72.194.10	2026-07-17 10:15:44.457
6fe6db3f-8fd5-46f9-9c3f-5f8f7644382f	497066ed-33e2-404f-af7f-410b5c95a3f6	User Authentication	Successfully logged into the CRM portal	182.72.194.10	2026-07-25 04:28:11.029
c04d483a-7130-4918-9d43-c1de9940395e	497066ed-33e2-404f-af7f-410b5c95a3f6	Lead Updated	Updated status of Lead #LD-2026-904 to Interested	182.72.194.10	2026-07-25 00:28:11.029
6809a942-73d0-4cf7-aedb-bc2a8074b33b	497066ed-33e2-404f-af7f-410b5c95a3f6	Branch Assigned	Assigned to Bangalore Branch operations team	182.72.194.10	2026-07-22 04:28:11.029
1198d4f2-fa22-47e4-a47e-9f8143ed2d05	497066ed-33e2-404f-af7f-410b5c95a3f6	Permission Modified	Updated module access permissions matrix	182.72.194.10	2026-07-18 04:28:11.029
eacca937-d63a-4478-aaed-4b94b44e0b79	bfefb561-0f3f-4353-bbe6-c07569904159	User Authentication	Successfully logged into the CRM portal	182.72.194.10	2026-08-01 17:55:25.54
694c33f2-2827-433c-a6f4-bb3d977b7143	bfefb561-0f3f-4353-bbe6-c07569904159	Lead Updated	Updated status of Lead #LD-2026-904 to Interested	182.72.194.10	2026-08-01 13:55:25.54
403bc306-5306-4b2c-a8e0-257800815e78	bfefb561-0f3f-4353-bbe6-c07569904159	Branch Assigned	Assigned to Bangalore Branch operations team	182.72.194.10	2026-07-29 17:55:25.54
c71db09c-4cec-4a7b-b622-ef583adb5293	bfefb561-0f3f-4353-bbe6-c07569904159	Permission Modified	Updated module access permissions matrix	182.72.194.10	2026-07-25 17:55:25.54
291eac75-7369-440a-a964-a8f38e1bf71d	3f020d83-4742-40e5-862a-ce47b1c645ba	User Authentication	Successfully logged into the CRM portal	182.72.194.10	2026-08-01 17:57:30.314
ec51bc02-4065-4455-aa86-8e82382c1512	3f020d83-4742-40e5-862a-ce47b1c645ba	Lead Updated	Updated status of Lead #LD-2026-904 to Interested	182.72.194.10	2026-08-01 13:57:30.314
7b91d465-6aeb-47a3-a785-b7262b13d548	3f020d83-4742-40e5-862a-ce47b1c645ba	Branch Assigned	Assigned to Bangalore Branch operations team	182.72.194.10	2026-07-29 17:57:30.314
a8561454-7b4c-462a-8e77-173b61d3aa3a	3f020d83-4742-40e5-862a-ce47b1c645ba	Permission Modified	Updated module access permissions matrix	182.72.194.10	2026-07-25 17:57:30.314
1e079b22-c9e4-41a6-9ce4-088937778ec7	fd177f03-ff78-4798-a653-2cc73a274ed7	User Authentication	Successfully logged into the CRM portal	182.72.194.10	2026-08-03 16:04:21.988
eb733153-f359-44d3-81db-6633a88e62d1	fd177f03-ff78-4798-a653-2cc73a274ed7	Lead Updated	Updated status of Lead #LD-2026-904 to Interested	182.72.194.10	2026-08-03 12:04:21.988
a739397e-fbf8-48ce-8d9a-42eaf8893bf7	fd177f03-ff78-4798-a653-2cc73a274ed7	Branch Assigned	Assigned to Bangalore Branch operations team	182.72.194.10	2026-07-31 16:04:21.988
d2f39615-42d2-4e86-911a-3db2d3923666	fd177f03-ff78-4798-a653-2cc73a274ed7	Permission Modified	Updated module access permissions matrix	182.72.194.10	2026-07-27 16:04:21.988
99e9419f-5898-4e6a-b498-70b32761bcfc	fd7adb38-69f7-4844-9f5f-678d6d9034af	User Authentication	Successfully logged into the CRM portal	182.72.194.10	2026-08-04 06:37:17.994
aa5d6549-c74b-49c4-9264-c4611c0f9937	fd7adb38-69f7-4844-9f5f-678d6d9034af	Lead Updated	Updated status of Lead #LD-2026-904 to Interested	182.72.194.10	2026-08-04 02:37:17.994
72eca17f-d2aa-4102-921e-d5158218071b	fd7adb38-69f7-4844-9f5f-678d6d9034af	Branch Assigned	Assigned to Bangalore Branch operations team	182.72.194.10	2026-08-01 06:37:17.994
f9a44865-b2fb-40b8-a20b-686e587a3158	fd7adb38-69f7-4844-9f5f-678d6d9034af	Permission Modified	Updated module access permissions matrix	182.72.194.10	2026-07-28 06:37:17.994
d5c34921-71b1-4560-9b88-55259a14db87	47f0ce38-610d-4b9a-9454-79cb5bfcfe6e	User Authentication	Successfully logged into the CRM portal	182.72.194.10	2026-08-04 09:50:54.516
b1561201-b6b8-4c15-842e-e0cf6a6f240a	47f0ce38-610d-4b9a-9454-79cb5bfcfe6e	Lead Updated	Updated status of Lead #LD-2026-904 to Interested	182.72.194.10	2026-08-04 05:50:54.516
ebdd8b14-88ec-47ec-8e2f-c062f0d443a9	47f0ce38-610d-4b9a-9454-79cb5bfcfe6e	Branch Assigned	Assigned to Bangalore Branch operations team	182.72.194.10	2026-08-01 09:50:54.516
b1234c96-0642-4020-b116-d2092a06e326	47f0ce38-610d-4b9a-9454-79cb5bfcfe6e	Permission Modified	Updated module access permissions matrix	182.72.194.10	2026-07-28 09:50:54.516
ca95c953-820c-42fe-b6f4-81571b2fb08b	a02e7071-63be-465a-8477-7cf662d26085	User Authentication	Successfully logged into the CRM portal	182.72.194.10	2026-08-04 14:22:31.267
ea7dd0fd-67df-4620-a58c-6d9583f5c5f4	a02e7071-63be-465a-8477-7cf662d26085	Lead Updated	Updated status of Lead #LD-2026-904 to Interested	182.72.194.10	2026-08-04 10:22:31.267
dc7de067-e9b4-4be1-a5a4-6d412e1addc0	a02e7071-63be-465a-8477-7cf662d26085	Branch Assigned	Assigned to Bangalore Branch operations team	182.72.194.10	2026-08-01 14:22:31.267
4c584ac0-667d-491a-bc89-b2aad5d8d349	a02e7071-63be-465a-8477-7cf662d26085	Permission Modified	Updated module access permissions matrix	182.72.194.10	2026-07-28 14:22:31.267
ebecd9ca-9d23-41cb-95d5-f748c9df533c	0d392bf9-54db-46e5-b8a9-35c1b3c2dc00	User Authentication	Successfully logged into the CRM portal	182.72.194.10	2026-08-05 18:36:06.616
8dbd63a8-9292-4593-9941-f0524ed5cdda	0d392bf9-54db-46e5-b8a9-35c1b3c2dc00	Lead Updated	Updated status of Lead #LD-2026-904 to Interested	182.72.194.10	2026-08-05 14:36:06.616
e3c05b7e-247e-49c0-a659-616c5902a089	0d392bf9-54db-46e5-b8a9-35c1b3c2dc00	Branch Assigned	Assigned to Bangalore Branch operations team	182.72.194.10	2026-08-02 18:36:06.616
953aac36-4795-406e-a54e-77f6d7ec99ed	0d392bf9-54db-46e5-b8a9-35c1b3c2dc00	Permission Modified	Updated module access permissions matrix	182.72.194.10	2026-07-29 18:36:06.617
dd55da68-1115-40f0-9a03-90006dc3a59f	62dff6de-6d5e-4516-aa5e-93aa10168488	User Authentication	Successfully logged into the CRM portal	182.72.194.10	2026-08-06 05:24:12.195
797141b8-3cf6-4d2e-8e26-98ad7588fd45	62dff6de-6d5e-4516-aa5e-93aa10168488	Lead Updated	Updated status of Lead #LD-2026-904 to Interested	182.72.194.10	2026-08-06 01:24:12.195
46987b4e-4da0-45ac-bef7-b98584432436	62dff6de-6d5e-4516-aa5e-93aa10168488	Branch Assigned	Assigned to Bangalore Branch operations team	182.72.194.10	2026-08-03 05:24:12.195
29feb12e-6869-4063-b04d-21b207aa699f	62dff6de-6d5e-4516-aa5e-93aa10168488	Permission Modified	Updated module access permissions matrix	182.72.194.10	2026-07-30 05:24:12.195
\.


--
-- Data for Name: user_documents; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.user_documents (id, user_id, title, size, file_type, file_url, uploaded_at) FROM stdin;
6c080c32-e108-4503-ad64-037ad189c279	405bef2b-bb8f-40be-92e0-b5cb2dd25dcb	Identity Proof (Aadhaar/PAN)	1.4 MB	PDF	/documents/aadhaar_pan.pdf	2026-07-23 05:42:13.416
7ea52f11-a4de-4c20-b3d4-f44999848c3c	405bef2b-bb8f-40be-92e0-b5cb2dd25dcb	Employment Contract / Offer Letter	2.8 MB	PDF	/documents/offer_letter.pdf	2026-07-13 05:42:13.416
5e540036-eb50-405f-8288-2dbcabcc7da2	405bef2b-bb8f-40be-92e0-b5cb2dd25dcb	Academic Credentials Bundle	8.5 MB	ZIP	/documents/credentials.zip	2026-07-08 05:42:13.416
b8da2b80-ff90-4468-ad80-81551bd4bae2	405bef2b-bb8f-40be-92e0-b5cb2dd25dcb	Experience / Relieving Certificate	900 KB	PDF	/documents/relieving_cert.pdf	2026-06-23 05:42:13.416
c1be1c9e-979a-4b6a-9ebd-964dd31d2eaa	0fa5cc28-29c5-4cfb-a086-550d8c65c9a5	Identity Proof (Aadhaar/PAN)	1.4 MB	PDF	/documents/aadhaar_pan.pdf	2026-07-23 10:09:42.737
a5a96380-9876-4eb9-b15b-59a596bfa724	0fa5cc28-29c5-4cfb-a086-550d8c65c9a5	Employment Contract / Offer Letter	2.8 MB	PDF	/documents/offer_letter.pdf	2026-07-13 10:09:42.737
490d243d-6389-4555-98c9-20a770ea6f28	0fa5cc28-29c5-4cfb-a086-550d8c65c9a5	Academic Credentials Bundle	8.5 MB	ZIP	/documents/credentials.zip	2026-07-08 10:09:42.737
761b90f6-c83a-410f-8f0a-0105d4664922	0fa5cc28-29c5-4cfb-a086-550d8c65c9a5	Experience / Relieving Certificate	900 KB	PDF	/documents/relieving_cert.pdf	2026-06-23 10:09:42.737
ef82a264-081e-4f7c-bb8d-9be77b5d1ccc	c6433de7-e44e-4c7e-85a0-1a27adf5721a	Identity Proof (Aadhaar/PAN)	1.4 MB	PDF	/documents/aadhaar_pan.pdf	2026-07-24 03:45:53.066
61e59d6e-de73-4fe4-8129-69412ff33329	c6433de7-e44e-4c7e-85a0-1a27adf5721a	Employment Contract / Offer Letter	2.8 MB	PDF	/documents/offer_letter.pdf	2026-07-14 03:45:53.066
260158cb-f963-4796-8131-f98dc79f5ed2	c6433de7-e44e-4c7e-85a0-1a27adf5721a	Academic Credentials Bundle	8.5 MB	ZIP	/documents/credentials.zip	2026-07-09 03:45:53.066
34c4aee0-95aa-4faa-8d1e-234f0a737943	c6433de7-e44e-4c7e-85a0-1a27adf5721a	Experience / Relieving Certificate	900 KB	PDF	/documents/relieving_cert.pdf	2026-06-24 03:45:53.066
731b2979-bdad-4cc2-ba80-175a5b8a4598	fad31767-d111-4750-bd39-a5e4dd6bbaaa	Identity Proof (Aadhaar/PAN)	1.4 MB	PDF	/documents/aadhaar_pan.pdf	2026-07-24 10:15:44.545
7705fb12-d994-48bf-bde0-ed88ee63dd4a	fad31767-d111-4750-bd39-a5e4dd6bbaaa	Employment Contract / Offer Letter	2.8 MB	PDF	/documents/offer_letter.pdf	2026-07-14 10:15:44.545
1aa47836-e663-47e3-bed6-32fe38260a88	fad31767-d111-4750-bd39-a5e4dd6bbaaa	Academic Credentials Bundle	8.5 MB	ZIP	/documents/credentials.zip	2026-07-09 10:15:44.545
4856a407-2eb5-4200-a513-1ac4fd40ca3c	fad31767-d111-4750-bd39-a5e4dd6bbaaa	Experience / Relieving Certificate	900 KB	PDF	/documents/relieving_cert.pdf	2026-06-24 10:15:44.545
61138b90-c6ea-45f2-b9bd-146e989e9534	497066ed-33e2-404f-af7f-410b5c95a3f6	Identity Proof (Aadhaar/PAN)	1.4 MB	PDF	/documents/aadhaar_pan.pdf	2026-07-25 04:28:11.033
c2ba9ef7-13a5-4646-98b7-461a40fb6425	497066ed-33e2-404f-af7f-410b5c95a3f6	Employment Contract / Offer Letter	2.8 MB	PDF	/documents/offer_letter.pdf	2026-07-15 04:28:11.033
bdb026ee-947f-4bbb-a043-9c4553151533	497066ed-33e2-404f-af7f-410b5c95a3f6	Academic Credentials Bundle	8.5 MB	ZIP	/documents/credentials.zip	2026-07-10 04:28:11.033
0e1cf8bc-9471-40c6-b1fe-fd49a3526fed	497066ed-33e2-404f-af7f-410b5c95a3f6	Experience / Relieving Certificate	900 KB	PDF	/documents/relieving_cert.pdf	2026-06-25 04:28:11.033
8e62e0b3-71f4-4335-8a31-9bfe0ef93cde	bfefb561-0f3f-4353-bbe6-c07569904159	Identity Proof (Aadhaar/PAN)	1.4 MB	PDF	/documents/aadhaar_pan.pdf	2026-08-01 17:55:25.556
571b64ef-bb2f-476c-980d-7971a48bf5dd	bfefb561-0f3f-4353-bbe6-c07569904159	Employment Contract / Offer Letter	2.8 MB	PDF	/documents/offer_letter.pdf	2026-07-22 17:55:25.556
a5d106a7-6770-439a-9301-3686f720853d	bfefb561-0f3f-4353-bbe6-c07569904159	Academic Credentials Bundle	8.5 MB	ZIP	/documents/credentials.zip	2026-07-17 17:55:25.556
c86a2f4a-40a0-4e8f-bb9f-ef26d0b32d58	bfefb561-0f3f-4353-bbe6-c07569904159	Experience / Relieving Certificate	900 KB	PDF	/documents/relieving_cert.pdf	2026-07-02 17:55:25.556
0f68d26b-e1e0-4bbf-ae15-bd7591cad3e2	3f020d83-4742-40e5-862a-ce47b1c645ba	Identity Proof (Aadhaar/PAN)	1.4 MB	PDF	/documents/aadhaar_pan.pdf	2026-08-01 17:57:30.318
4fa2957a-a5d8-4787-94b2-56c3ef083293	3f020d83-4742-40e5-862a-ce47b1c645ba	Employment Contract / Offer Letter	2.8 MB	PDF	/documents/offer_letter.pdf	2026-07-22 17:57:30.318
8fa97260-4ccb-4fff-a90f-4367ef74e2fb	3f020d83-4742-40e5-862a-ce47b1c645ba	Academic Credentials Bundle	8.5 MB	ZIP	/documents/credentials.zip	2026-07-17 17:57:30.318
ff3d1cab-a5de-4cba-acee-ec166edbe614	3f020d83-4742-40e5-862a-ce47b1c645ba	Experience / Relieving Certificate	900 KB	PDF	/documents/relieving_cert.pdf	2026-07-02 17:57:30.318
d6955b7c-0512-44fd-9059-4fe813438b76	fd177f03-ff78-4798-a653-2cc73a274ed7	Identity Proof (Aadhaar/PAN)	1.4 MB	PDF	/documents/aadhaar_pan.pdf	2026-08-03 16:04:21.909
6422e285-6d6e-4285-b028-75ae577b93f8	fd177f03-ff78-4798-a653-2cc73a274ed7	Employment Contract / Offer Letter	2.8 MB	PDF	/documents/offer_letter.pdf	2026-07-24 16:04:21.909
ef50f108-498d-4a1e-9792-55228ea9912e	fd177f03-ff78-4798-a653-2cc73a274ed7	Academic Credentials Bundle	8.5 MB	ZIP	/documents/credentials.zip	2026-07-19 16:04:21.909
392f631d-e30d-40dd-b3f0-80c8a775c5ca	fd177f03-ff78-4798-a653-2cc73a274ed7	Experience / Relieving Certificate	900 KB	PDF	/documents/relieving_cert.pdf	2026-07-04 16:04:21.909
b71fd23b-95c5-49f5-af92-249b8a0fd732	fd7adb38-69f7-4844-9f5f-678d6d9034af	Identity Proof (Aadhaar/PAN)	1.4 MB	PDF	/documents/aadhaar_pan.pdf	2026-08-04 06:37:17.993
015b8b92-84b3-4523-9172-81144db96a32	fd7adb38-69f7-4844-9f5f-678d6d9034af	Employment Contract / Offer Letter	2.8 MB	PDF	/documents/offer_letter.pdf	2026-07-25 06:37:17.993
d8b4f22e-7df5-408a-bf79-045ee6c254b7	fd7adb38-69f7-4844-9f5f-678d6d9034af	Academic Credentials Bundle	8.5 MB	ZIP	/documents/credentials.zip	2026-07-20 06:37:17.993
7e645971-18f3-4493-938a-b3fd8e69f74d	fd7adb38-69f7-4844-9f5f-678d6d9034af	Experience / Relieving Certificate	900 KB	PDF	/documents/relieving_cert.pdf	2026-07-05 06:37:17.993
3b0f77f4-df80-417c-bc78-776e485c425a	47f0ce38-610d-4b9a-9454-79cb5bfcfe6e	Identity Proof (Aadhaar/PAN)	1.4 MB	PDF	/documents/aadhaar_pan.pdf	2026-08-04 09:50:54.525
7b5d9d68-b566-4b41-add8-fd3d1d78e480	47f0ce38-610d-4b9a-9454-79cb5bfcfe6e	Employment Contract / Offer Letter	2.8 MB	PDF	/documents/offer_letter.pdf	2026-07-25 09:50:54.525
ea759b12-4abd-46c8-90dd-65b0c37e2f8f	47f0ce38-610d-4b9a-9454-79cb5bfcfe6e	Academic Credentials Bundle	8.5 MB	ZIP	/documents/credentials.zip	2026-07-20 09:50:54.525
cbb5d5e9-eb2c-4769-b269-940b5e1a8709	47f0ce38-610d-4b9a-9454-79cb5bfcfe6e	Experience / Relieving Certificate	900 KB	PDF	/documents/relieving_cert.pdf	2026-07-05 09:50:54.525
0b86e8ca-3dcf-4311-9c35-7d92200c95ab	a02e7071-63be-465a-8477-7cf662d26085	Identity Proof (Aadhaar/PAN)	1.4 MB	PDF	/documents/aadhaar_pan.pdf	2026-08-04 14:22:31.287
70e083e3-1ee6-4bed-934a-9a5e860f6212	a02e7071-63be-465a-8477-7cf662d26085	Employment Contract / Offer Letter	2.8 MB	PDF	/documents/offer_letter.pdf	2026-07-25 14:22:31.287
09bef94e-ac63-42bb-9822-33dd89ffcd4d	a02e7071-63be-465a-8477-7cf662d26085	Academic Credentials Bundle	8.5 MB	ZIP	/documents/credentials.zip	2026-07-20 14:22:31.287
c4bdd166-0c7d-4e69-a6f7-3fca159e9bfa	a02e7071-63be-465a-8477-7cf662d26085	Experience / Relieving Certificate	900 KB	PDF	/documents/relieving_cert.pdf	2026-07-05 14:22:31.287
44b3a101-9d1a-41d3-b707-173c0117af42	0d392bf9-54db-46e5-b8a9-35c1b3c2dc00	Identity Proof (Aadhaar/PAN)	1.4 MB	PDF	/documents/aadhaar_pan.pdf	2026-08-05 18:36:06.616
b8ced859-a377-4025-838e-454134aea984	0d392bf9-54db-46e5-b8a9-35c1b3c2dc00	Employment Contract / Offer Letter	2.8 MB	PDF	/documents/offer_letter.pdf	2026-07-26 18:36:06.616
c9989aef-1ddb-4d43-840a-219e44f06f47	0d392bf9-54db-46e5-b8a9-35c1b3c2dc00	Academic Credentials Bundle	8.5 MB	ZIP	/documents/credentials.zip	2026-07-21 18:36:06.616
19278b72-b9dc-4cf1-9e7b-bc03a7ebf7ea	0d392bf9-54db-46e5-b8a9-35c1b3c2dc00	Experience / Relieving Certificate	900 KB	PDF	/documents/relieving_cert.pdf	2026-07-06 18:36:06.616
e5232814-0e7b-445b-b8d3-e0093c4a4bd3	62dff6de-6d5e-4516-aa5e-93aa10168488	Identity Proof (Aadhaar/PAN)	1.4 MB	PDF	/documents/aadhaar_pan.pdf	2026-08-06 05:24:12.182
3c945637-1fe0-4950-a6d5-4dd83d1126df	62dff6de-6d5e-4516-aa5e-93aa10168488	Employment Contract / Offer Letter	2.8 MB	PDF	/documents/offer_letter.pdf	2026-07-27 05:24:12.182
06b2faa5-e77d-4dd5-b7c7-a9c0c028931f	62dff6de-6d5e-4516-aa5e-93aa10168488	Academic Credentials Bundle	8.5 MB	ZIP	/documents/credentials.zip	2026-07-22 05:24:12.182
02d19d97-c128-4710-9d5f-8cc577ef849d	62dff6de-6d5e-4516-aa5e-93aa10168488	Experience / Relieving Certificate	900 KB	PDF	/documents/relieving_cert.pdf	2026-07-07 05:24:12.182
\.


--
-- Data for Name: user_sessions; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.user_sessions (id, user_id, device, ip_address, location, login_time, is_current) FROM stdin;
13a46edb-05d9-4b98-809d-4139da12265c	405bef2b-bb8f-40be-92e0-b5cb2dd25dcb	Chrome on Windows 11	182.72.194.10	Bangalore, India	2026-07-23 05:42:13.408	t
ef83c8cd-35dd-4507-9118-d32bd326b2f2	405bef2b-bb8f-40be-92e0-b5cb2dd25dcb	Safari on iPhone 15 Pro	49.207.218.44	Bangalore, India	2026-07-21 05:42:13.408	f
d3f891ba-a505-47c8-b827-a41d18a2dba0	405bef2b-bb8f-40be-92e0-b5cb2dd25dcb	Firefox on macOS Sonoma	182.72.194.10	Bangalore, India	2026-07-18 05:42:13.408	f
3419baa6-d5c2-4d30-81fd-e32e22f25464	0fa5cc28-29c5-4cfb-a086-550d8c65c9a5	Chrome on Windows 11	182.72.194.10	Bangalore, India	2026-07-23 10:09:42.586	t
08933c7f-e59c-4a38-a460-ad327e9f1c85	0fa5cc28-29c5-4cfb-a086-550d8c65c9a5	Safari on iPhone 15 Pro	49.207.218.44	Bangalore, India	2026-07-21 10:09:42.586	f
29f3a31a-e19d-4b71-ad8b-c6764c14d802	0fa5cc28-29c5-4cfb-a086-550d8c65c9a5	Firefox on macOS Sonoma	182.72.194.10	Bangalore, India	2026-07-18 10:09:42.586	f
01dbecd9-499a-4fe4-990a-65f2f016efb7	c6433de7-e44e-4c7e-85a0-1a27adf5721a	Chrome on Windows 11	182.72.194.10	Bangalore, India	2026-07-24 03:45:52.847	t
270f3b6a-89f9-4dfb-b3ed-1b7dcf5d863e	c6433de7-e44e-4c7e-85a0-1a27adf5721a	Safari on iPhone 15 Pro	49.207.218.44	Bangalore, India	2026-07-22 03:45:52.847	f
bdaa3ea5-4327-43e7-aa25-bf2fb30af84c	c6433de7-e44e-4c7e-85a0-1a27adf5721a	Firefox on macOS Sonoma	182.72.194.10	Bangalore, India	2026-07-19 03:45:52.847	f
75c60098-73f0-4a7e-93a1-136b9e550f70	fad31767-d111-4750-bd39-a5e4dd6bbaaa	Chrome on Windows 11	182.72.194.10	Bangalore, India	2026-07-24 10:15:44.456	t
33bd727a-b8cb-4bac-bb7f-79959e398833	fad31767-d111-4750-bd39-a5e4dd6bbaaa	Safari on iPhone 15 Pro	49.207.218.44	Bangalore, India	2026-07-22 10:15:44.456	f
29196147-f926-4e12-965a-fe4793504fbd	fad31767-d111-4750-bd39-a5e4dd6bbaaa	Firefox on macOS Sonoma	182.72.194.10	Bangalore, India	2026-07-19 10:15:44.456	f
f685d242-154f-43e9-b80a-094ba55ed883	497066ed-33e2-404f-af7f-410b5c95a3f6	Chrome on Windows 11	182.72.194.10	Bangalore, India	2026-07-25 04:28:11.211	t
54e825a3-ce64-4361-9c3a-78cbbe16f07d	497066ed-33e2-404f-af7f-410b5c95a3f6	Safari on iPhone 15 Pro	49.207.218.44	Bangalore, India	2026-07-23 04:28:11.211	f
46c415a3-777c-4aeb-a21c-b0133fcd56e0	497066ed-33e2-404f-af7f-410b5c95a3f6	Firefox on macOS Sonoma	182.72.194.10	Bangalore, India	2026-07-20 04:28:11.211	f
6d203e87-0f7f-41db-ae90-90d992e759a9	bfefb561-0f3f-4353-bbe6-c07569904159	Chrome on Windows 11	182.72.194.10	Bangalore, India	2026-08-01 17:55:25.54	t
6900dd23-76d5-4e15-a817-2265b8c104c2	bfefb561-0f3f-4353-bbe6-c07569904159	Safari on iPhone 15 Pro	49.207.218.44	Bangalore, India	2026-07-30 17:55:25.54	f
fdf24530-2725-4298-8b61-7367ef4ec49c	bfefb561-0f3f-4353-bbe6-c07569904159	Firefox on macOS Sonoma	182.72.194.10	Bangalore, India	2026-07-27 17:55:25.54	f
3904b7af-f21b-4111-9f05-43db9b074be2	3f020d83-4742-40e5-862a-ce47b1c645ba	Chrome on Windows 11	182.72.194.10	Bangalore, India	2026-08-01 17:57:30.315	t
50900a5d-7a05-4747-b62c-c66cb17265dc	3f020d83-4742-40e5-862a-ce47b1c645ba	Safari on iPhone 15 Pro	49.207.218.44	Bangalore, India	2026-07-30 17:57:30.315	f
056afdc4-5104-42e9-a793-de17040577b2	3f020d83-4742-40e5-862a-ce47b1c645ba	Firefox on macOS Sonoma	182.72.194.10	Bangalore, India	2026-07-27 17:57:30.315	f
592ec466-26ff-451c-9d97-83dae52528b5	fd177f03-ff78-4798-a653-2cc73a274ed7	Chrome on Windows 11	182.72.194.10	Bangalore, India	2026-08-03 16:04:21.989	t
c2495764-134d-4681-9f11-dc34800eed56	fd177f03-ff78-4798-a653-2cc73a274ed7	Safari on iPhone 15 Pro	49.207.218.44	Bangalore, India	2026-08-01 16:04:21.989	f
c4d7c63f-3ac2-4291-b5aa-758d37aa91e8	fd177f03-ff78-4798-a653-2cc73a274ed7	Firefox on macOS Sonoma	182.72.194.10	Bangalore, India	2026-07-29 16:04:21.989	f
64b2c0aa-ad78-4266-9b9a-fcdeca843da7	fd7adb38-69f7-4844-9f5f-678d6d9034af	Chrome on Windows 11	182.72.194.10	Bangalore, India	2026-08-04 06:37:17.989	t
3626fc6e-5c9c-44b2-bcbb-c03d2817fa02	fd7adb38-69f7-4844-9f5f-678d6d9034af	Safari on iPhone 15 Pro	49.207.218.44	Bangalore, India	2026-08-02 06:37:17.989	f
7bd8fd3c-ba94-4391-a55e-02a793b06d49	fd7adb38-69f7-4844-9f5f-678d6d9034af	Firefox on macOS Sonoma	182.72.194.10	Bangalore, India	2026-07-30 06:37:17.989	f
275552d2-f102-4792-82b9-325a6ad86f79	47f0ce38-610d-4b9a-9454-79cb5bfcfe6e	Chrome on Windows 11	182.72.194.10	Bangalore, India	2026-08-04 09:50:54.499	t
9f847298-79dc-4cf1-af93-cd1792dd755e	47f0ce38-610d-4b9a-9454-79cb5bfcfe6e	Safari on iPhone 15 Pro	49.207.218.44	Bangalore, India	2026-08-02 09:50:54.499	f
796dee82-37d9-4a18-a4a5-213452920416	47f0ce38-610d-4b9a-9454-79cb5bfcfe6e	Firefox on macOS Sonoma	182.72.194.10	Bangalore, India	2026-07-30 09:50:54.499	f
54a72b88-0292-4de2-ade7-045fc316f008	a02e7071-63be-465a-8477-7cf662d26085	Chrome on Windows 11	182.72.194.10	Bangalore, India	2026-08-04 14:21:56.636	t
961ffd41-e237-4dc9-8c3b-7713b87ffdc8	a02e7071-63be-465a-8477-7cf662d26085	Safari on iPhone 15 Pro	49.207.218.44	Bangalore, India	2026-08-02 14:21:56.636	f
ce79b16d-c5b8-4446-849e-df5a858e2d1e	a02e7071-63be-465a-8477-7cf662d26085	Firefox on macOS Sonoma	182.72.194.10	Bangalore, India	2026-07-30 14:21:56.636	f
030ec953-704d-441a-87b0-7554cf2e0c4c	0d392bf9-54db-46e5-b8a9-35c1b3c2dc00	Chrome on Windows 11	182.72.194.10	Bangalore, India	2026-08-05 18:36:06.6	t
50627b53-3e6b-45f0-9699-5bb733d10242	0d392bf9-54db-46e5-b8a9-35c1b3c2dc00	Safari on iPhone 15 Pro	49.207.218.44	Bangalore, India	2026-08-03 18:36:06.6	f
02533de1-d9f0-412d-92ad-d23f11ae954a	0d392bf9-54db-46e5-b8a9-35c1b3c2dc00	Firefox on macOS Sonoma	182.72.194.10	Bangalore, India	2026-07-31 18:36:06.6	f
f8b37cd3-5e39-4fbd-bd69-435e22c67d86	62dff6de-6d5e-4516-aa5e-93aa10168488	Chrome on Windows 11	182.72.194.10	Bangalore, India	2026-08-06 05:24:12.151	t
b60d08a5-8856-4666-90c1-bbb3df7f597c	62dff6de-6d5e-4516-aa5e-93aa10168488	Safari on iPhone 15 Pro	49.207.218.44	Bangalore, India	2026-08-04 05:24:12.152	f
a00f2cd8-a6c2-4138-8176-165483197274	62dff6de-6d5e-4516-aa5e-93aa10168488	Firefox on macOS Sonoma	182.72.194.10	Bangalore, India	2026-08-01 05:24:12.152	f
\.


--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.users (id, organization_id, branch_id, employee_code, first_name, last_name, mobile, email, password_hash, designation, joining_date, profile_photo, last_login, status, created_at, updated_at, deleted_at, custom_permissions, permission_template_id) FROM stdin;
7ec5e4d1-e966-4e4a-a86c-4ff78af45688	d3b07384-d113-4959-a5d2-fc39f7cf7f86	\N	EMP002	Super	Admin	9876543210	admin@vtech.com	$argon2id$v=19$m=65536,p=4,t=3$rNghvbthpfZqPpAuJx9zuQ$wtJtXxoyce7FuWa1Pah/9g+J4geEUzBcgTKm4Brxy+8	Branch Admin	2026-07-23 00:00:00	\N	2026-08-06 07:10:20.462	ACTIVE	2026-07-23 04:11:13.512	2026-08-06 07:10:20.464	\N	\N	\N
3e14dd29-5b1b-43ab-aa8f-7ee9989795fe	d3b07384-d113-4959-a5d2-fc39f7cf7f86	\N	EMP0093	Akarsh	C	09148075100	akarsh1915@gmail.com	e8fae21baeb4510bcc25fd8368580a338a571acb7bb9d123e257657e86ba63cd	ews	2026-07-23 00:00:00	\N	\N	DELETED	2026-07-23 05:09:57.008	2026-07-24 07:33:04.899	2026-07-24 07:33:04.898	\N	\N
405bef2b-bb8f-40be-92e0-b5cb2dd25dcb	d3b07384-d113-4959-a5d2-fc39f7cf7f86	\N	EMP0077	Akarsh	C	09148075100	akarsh195@gmail.com	e8fae21baeb4510bcc25fd8368580a338a571acb7bb9d123e257657e86ba63cd	m	2026-07-23 00:00:00	\N	\N	DELETED	2026-07-23 05:19:55.512	2026-07-24 07:33:26.243	2026-07-24 07:33:26.241	\N	\N
5904cdd0-7509-4c10-8c88-5573b3ca1cff	d3b07384-d113-4959-a5d2-fc39f7cf7f86	5ef73fc7-4c86-497a-a1db-e0b3574ec6c6	EMP0020	naveen	l	8546955696	naveen@gmail.com	$argon2id$v=19$m=65536,p=4,t=3$kvqDaBtavpEVbHQ7CCnn0Q$5HHGwcAiFJ+Dxrww0GqdqfS7Jnop27CCRJiaoxdBkT0	Telecaller	2026-08-05 00:00:00	\N	2026-08-06 07:06:44.51	ACTIVE	2026-08-05 16:56:57.442	2026-08-06 07:06:44.512	\N	[{"module": "Dashboard", "subText": "Dashboard access and overview permissions", "permissions": {"edit": false, "view": true, "export": false}, "allowedActions": ["view", "edit", "export"]}, {"module": "WhatsApp", "subText": "Official WhatsApp messaging & templates", "permissions": {"view": false, "assign": false, "create": false, "export": false}, "allowedActions": ["view", "create", "assign", "export"]}, {"module": "Leads", "subText": "Lead management and assignment parameters", "permissions": {"edit": true, "view": true, "assign": false, "create": true, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "assign", "export"]}, {"module": "Follow-ups", "subText": "Follow-up management and log tracking", "permissions": {"edit": true, "view": true, "create": true, "delete": false}, "allowedActions": ["view", "create", "edit", "delete"]}, {"module": "Counseling", "subText": "Counseling & sessions schedule controls", "permissions": {"edit": false, "view": false, "assign": false, "create": false}, "allowedActions": ["view", "create", "edit", "assign"]}, {"module": "Admissions", "subText": "Student application and enrollment portal", "permissions": {"edit": false, "view": false, "create": false, "export": false, "approve": false}, "allowedActions": ["view", "create", "edit", "approve", "export"]}, {"module": "Students", "subText": "Enrolled student directory and profile management", "permissions": {"edit": false, "view": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "export"]}, {"module": "Finance", "subText": "Fee payments, ledger & transaction records", "permissions": {"view": false, "print": false, "export": false, "approve": false}, "allowedActions": ["view", "approve", "export", "print"]}, {"module": "Documents", "subText": "Uploaded student certificates & files", "permissions": {"view": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "delete", "export"]}, {"module": "Communication", "subText": "SMS, Email & WhatsApp messaging logs", "permissions": {"view": false, "assign": false, "create": false, "export": false}, "allowedActions": ["view", "create", "assign", "export"]}, {"module": "Tasks & Calendar", "subText": "Staff schedule, reminders & task tracking", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete", "assign"]}, {"module": "Meetings", "subText": "Campus visits and demo schedules", "permissions": {"edit": false, "view": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete"]}, {"module": "Reports", "subText": "Performance analytics & exportable reports", "permissions": {"view": false, "print": false, "export": false}, "allowedActions": ["view", "export", "print"]}, {"module": "User Management", "subText": "Staff accounts & access rights control", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete", "assign"]}, {"module": "Roles & Permissions", "subText": "Permission template matrix & access configuration", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false, "approve": false}, "allowedActions": ["view", "create", "edit", "delete", "assign", "approve"]}, {"module": "Academic Masters", "subText": "Programs, specializations, and course offerings", "permissions": {"edit": false, "view": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "export"]}, {"module": "Branch Settings", "subText": "Branch profile & system configuration parameters", "permissions": {"edit": false, "view": false}, "allowedActions": ["view", "edit"]}]	225ee1ee-02be-4e92-8401-03efa593a9cf
46af84f2-91fd-48a2-b769-b4dd88b307be	d3b07384-d113-4959-a5d2-fc39f7cf7f86	5ef73fc7-4c86-497a-a1db-e0b3574ec6c6	EMP0029	Chethan	S	7026496890	tumkurtumkur796@gmail.com	e8fae21baeb4510bcc25fd8368580a338a571acb7bb9d123e257657e86ba63cd	telecaller	2026-07-23 00:00:00	http://localhost:3001/uploads/profiles/WhatsApp-Image-2026-05-07-at-8.34.13-PM-1784782697132-45334804.jpeg	\N	DELETED	2026-07-23 05:02:35.513	2026-07-24 07:33:14.288	2026-07-24 07:33:14.286	\N	\N
c6433de7-e44e-4c7e-85a0-1a27adf5721a	d3b07384-d113-4959-a5d2-fc39f7cf7f86	5ef73fc7-4c86-497a-a1db-e0b3574ec6c6	EMP009	Jithin	GK	08317332769	jithingk@gmail.com	$argon2id$v=19$m=65536,p=4,t=3$Ryt8zV+nvR/mYRCzgMkTuw$F6Ol3G1Xxzr2kEN+RH5qdG6+hoLMwTkChMVmSr4ac3M	Telecaller	2026-08-01 00:00:00	\N	2026-08-04 16:12:51.64	ACTIVE	2026-07-24 03:45:50.409	2026-08-04 16:12:51.642	\N	[{"module": "Dashboard", "subText": "Dashboard access and overview permissions", "permissions": {"edit": false, "view": true, "export": false}, "allowedActions": ["view", "edit", "export"]}, {"module": "WhatsApp", "subText": "Official WhatsApp messaging & templates", "permissions": {"view": false, "assign": false, "create": false, "export": false}, "allowedActions": ["view", "create", "assign", "export"]}, {"module": "Leads", "subText": "Lead management and assignment parameters", "permissions": {"edit": true, "view": true, "assign": false, "create": true, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "assign", "export"]}, {"module": "Follow-ups", "subText": "Follow-up management and log tracking", "permissions": {"edit": true, "view": true, "create": true, "delete": false}, "allowedActions": ["view", "create", "edit", "delete"]}, {"module": "Counseling", "subText": "Counseling & sessions schedule controls", "permissions": {"edit": false, "view": false, "assign": false, "create": false}, "allowedActions": ["view", "create", "edit", "assign"]}, {"module": "Meetings", "subText": "Campus visits and demo schedules", "permissions": {"edit": false, "view": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete"]}, {"module": "Admissions", "subText": "Student application and enrollment portal", "permissions": {"edit": false, "view": false, "create": false, "export": false, "approve": false}, "allowedActions": ["view", "create", "edit", "approve", "export"]}, {"module": "Students", "subText": "Enrolled student directory and profile management", "permissions": {"edit": false, "view": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "export"]}, {"module": "Finance", "subText": "Fee payments, ledger & transaction records", "permissions": {"view": false, "print": false, "export": false, "approve": false}, "allowedActions": ["view", "approve", "export", "print"]}, {"module": "Documents", "subText": "Uploaded student certificates & files", "permissions": {"view": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "delete", "export"]}, {"module": "Communication", "subText": "SMS, Email & WhatsApp messaging logs", "permissions": {"view": false, "assign": false, "create": false, "export": false}, "allowedActions": ["view", "create", "assign", "export"]}, {"module": "Tasks & Calendar", "subText": "Staff schedule, reminders & task tracking", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete", "assign"]}, {"module": "Reports", "subText": "Performance analytics & exportable reports", "permissions": {"view": false, "print": false, "export": false}, "allowedActions": ["view", "export", "print"]}, {"module": "User Management", "subText": "Staff accounts & access rights control", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete", "assign"]}, {"module": "Roles & Permissions", "subText": "Permission template matrix & access configuration", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false, "approve": false}, "allowedActions": ["view", "create", "edit", "delete", "assign", "approve"]}, {"module": "Academic Masters", "subText": "Programs, specializations, and course offerings", "permissions": {"edit": false, "view": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "export"]}, {"module": "Branch Settings", "subText": "Branch profile & system configuration parameters", "permissions": {"edit": false, "view": false}, "allowedActions": ["view", "edit"]}]	225ee1ee-02be-4e92-8401-03efa593a9cf
fad31767-d111-4750-bd39-a5e4dd6bbaaa	d3b07384-d113-4959-a5d2-fc39f7cf7f86	5ef73fc7-4c86-497a-a1db-e0b3574ec6c6	EMP0097	pooja	j	7896320145	pooja@gmail.com	e8fae21baeb4510bcc25fd8368580a338a571acb7bb9d123e257657e86ba63cd	Counselor	2026-08-01 00:00:00	\N	\N	ACTIVE	2026-07-24 10:15:38.542	2026-08-01 05:41:30.051	\N	[{"module": "Dashboard", "subText": "Dashboard access and overview permissions", "permissions": {"edit": false, "view": true, "export": false}, "allowedActions": ["view", "edit", "export"]}, {"module": "WhatsApp", "subText": "Official WhatsApp messaging & templates", "permissions": {"view": false, "assign": false, "create": false, "export": false}, "allowedActions": ["view", "create", "assign", "export"]}, {"module": "Leads", "subText": "Lead management and assignment parameters", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "assign", "export"]}, {"module": "Follow-ups", "subText": "Follow-up management and log tracking", "permissions": {"edit": false, "view": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete"]}, {"module": "Counseling", "subText": "Counseling & sessions schedule controls", "permissions": {"edit": true, "view": true, "assign": true, "create": true}, "allowedActions": ["view", "create", "edit", "assign"]}, {"module": "Meetings", "subText": "Campus visits and demo schedules", "permissions": {"edit": false, "view": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete"]}, {"module": "Admissions", "subText": "Student application and enrollment portal", "permissions": {"edit": false, "view": false, "create": false, "export": false, "approve": false}, "allowedActions": ["view", "create", "edit", "approve", "export"]}, {"module": "Students", "subText": "Enrolled student directory and profile management", "permissions": {"edit": true, "view": true, "create": true, "delete": true, "export": true}, "allowedActions": ["view", "create", "edit", "delete", "export"]}, {"module": "Finance", "subText": "Fee payments, ledger & transaction records", "permissions": {"view": false, "print": false, "export": false, "approve": false}, "allowedActions": ["view", "approve", "export", "print"]}, {"module": "Documents", "subText": "Uploaded student certificates & files", "permissions": {"view": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "delete", "export"]}, {"module": "Communication", "subText": "SMS, Email & WhatsApp messaging logs", "permissions": {"view": false, "assign": false, "create": false, "export": false}, "allowedActions": ["view", "create", "assign", "export"]}, {"module": "Tasks & Calendar", "subText": "Staff schedule, reminders & task tracking", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete", "assign"]}, {"module": "Reports", "subText": "Performance analytics & exportable reports", "permissions": {"view": false, "print": false, "export": false}, "allowedActions": ["view", "export", "print"]}, {"module": "User Management", "subText": "Staff accounts & access rights control", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete", "assign"]}, {"module": "Roles & Permissions", "subText": "Permission template matrix & access configuration", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false, "approve": false}, "allowedActions": ["view", "create", "edit", "delete", "assign", "approve"]}, {"module": "Academic Masters", "subText": "Programs, specializations, and course offerings", "permissions": {"edit": false, "view": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "export"]}, {"module": "Branch Settings", "subText": "Branch profile & system configuration parameters", "permissions": {"edit": false, "view": false}, "allowedActions": ["view", "edit"]}]	c554fa5c-89cb-43b3-a48f-6d8b7e145bf2
62dff6de-6d5e-4516-aa5e-93aa10168488	d3b07384-d113-4959-a5d2-fc39f7cf7f86	\N	EMP004	Malli	CD	9876543213	malli@gmail.com	$argon2id$v=19$m=65536,p=4,t=3$0ITZHK0z/C001U99fbQT4Q$SQu2tSeeamtgF2T33TLmA8p1SGlzHUpIJYgIWk385XY	Counselor	2026-08-04 00:00:00	\N	2026-08-05 18:37:41.602	ACTIVE	2026-08-04 09:59:43.578	2026-08-05 18:37:41.603	\N	[{"module": "Dashboard", "subText": "Dashboard access and overview permissions", "permissions": {"edit": false, "view": true, "export": false}, "allowedActions": ["view", "edit", "export"]}, {"module": "WhatsApp", "subText": "Official WhatsApp messaging & templates", "permissions": {"view": false, "assign": false, "create": false, "export": false}, "allowedActions": ["view", "create", "assign", "export"]}, {"module": "Leads", "subText": "Lead management and assignment parameters", "permissions": {"edit": true, "view": true, "assign": true, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "assign", "export"]}, {"module": "Follow-ups", "subText": "Follow-up management and log tracking", "permissions": {"edit": true, "view": true, "create": true, "delete": false}, "allowedActions": ["view", "create", "edit", "delete"]}, {"module": "Counseling", "subText": "Counseling & sessions schedule controls", "permissions": {"edit": true, "view": true, "assign": false, "create": true}, "allowedActions": ["view", "create", "edit", "assign"]}, {"module": "Admissions", "subText": "Student application and enrollment portal", "permissions": {"edit": false, "view": false, "create": false, "export": false, "approve": false}, "allowedActions": ["view", "create", "edit", "approve", "export"]}, {"module": "Students", "subText": "Enrolled student directory and profile management", "permissions": {"edit": false, "view": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "export"]}, {"module": "Finance", "subText": "Fee payments, ledger & transaction records", "permissions": {"view": false, "print": false, "export": false, "approve": false}, "allowedActions": ["view", "approve", "export", "print"]}, {"module": "Documents", "subText": "Uploaded student certificates & files", "permissions": {"view": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "delete", "export"]}, {"module": "Communication", "subText": "SMS, Email & WhatsApp messaging logs", "permissions": {"view": false, "assign": false, "create": false, "export": false}, "allowedActions": ["view", "create", "assign", "export"]}, {"module": "Tasks & Calendar", "subText": "Staff schedule, reminders & task tracking", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete", "assign"]}, {"module": "Meetings", "subText": "Campus visits and demo schedules", "permissions": {"edit": true, "view": true, "create": true, "delete": false}, "allowedActions": ["view", "create", "edit", "delete"]}, {"module": "Reports", "subText": "Performance analytics & exportable reports", "permissions": {"view": false, "print": false, "export": false}, "allowedActions": ["view", "export", "print"]}, {"module": "User Management", "subText": "Staff accounts & access rights control", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete", "assign"]}, {"module": "Roles & Permissions", "subText": "Permission template matrix & access configuration", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false, "approve": false}, "allowedActions": ["view", "create", "edit", "delete", "assign", "approve"]}, {"module": "Academic Masters", "subText": "Programs, specializations, and course offerings", "permissions": {"edit": false, "view": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "export"]}, {"module": "Branch Settings", "subText": "Branch profile & system configuration parameters", "permissions": {"edit": false, "view": false}, "allowedActions": ["view", "edit"]}]	c554fa5c-89cb-43b3-a48f-6d8b7e145bf2
fd177f03-ff78-4798-a653-2cc73a274ed7	d3b07384-d113-4959-a5d2-fc39f7cf7f86	\N	EMP0082	kiran	g	9148075100	kiran@gmail.com	$argon2id$v=19$m=65536,p=4,t=3$bAFfuYKE6iJl29+uJ9lvpQ$OhBCd9RpihgKqusTDUzmi1aRKLKH+N9h0gt483xpl4o	Telecaller	2026-08-03 00:00:00	\N	2026-08-04 18:03:53.635	ACTIVE	2026-08-01 19:31:31.547	2026-08-04 18:03:53.636	\N	[{"module": "Dashboard", "subText": "Dashboard access and overview permissions", "permissions": {"edit": false, "view": true, "export": false}, "allowedActions": ["view", "edit", "export"]}, {"module": "WhatsApp", "subText": "Official WhatsApp messaging & templates", "permissions": {"view": false, "assign": false, "create": false, "export": false}, "allowedActions": ["view", "create", "assign", "export"]}, {"module": "Leads", "subText": "Lead management and assignment parameters", "permissions": {"edit": true, "view": true, "assign": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "assign", "export"]}, {"module": "Follow-ups", "subText": "Follow-up management and log tracking", "permissions": {"edit": false, "view": true, "create": true, "delete": false}, "allowedActions": ["view", "create", "edit", "delete"]}, {"module": "Counseling", "subText": "Counseling & sessions schedule controls", "permissions": {"edit": true, "view": true, "assign": true, "create": true}, "allowedActions": ["view", "create", "edit", "assign"]}, {"module": "Admissions", "subText": "Student application and enrollment portal", "permissions": {"edit": false, "view": false, "create": false, "export": false, "approve": false}, "allowedActions": ["view", "create", "edit", "approve", "export"]}, {"module": "Students", "subText": "Enrolled student directory and profile management", "permissions": {"edit": false, "view": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "export"]}, {"module": "Finance", "subText": "Fee payments, ledger & transaction records", "permissions": {"view": true, "print": false, "export": false, "approve": false}, "allowedActions": ["view", "approve", "export", "print"]}, {"module": "Documents", "subText": "Uploaded student certificates & files", "permissions": {"view": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "delete", "export"]}, {"module": "Communication", "subText": "SMS, Email & WhatsApp messaging logs", "permissions": {"view": false, "assign": false, "create": false, "export": false}, "allowedActions": ["view", "create", "assign", "export"]}, {"module": "Tasks & Calendar", "subText": "Staff schedule, reminders & task tracking", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete", "assign"]}, {"module": "Meetings", "subText": "Campus visits and demo schedules", "permissions": {"edit": false, "view": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete"]}, {"module": "Reports", "subText": "Performance analytics & exportable reports", "permissions": {"view": false, "print": false, "export": false}, "allowedActions": ["view", "export", "print"]}, {"module": "User Management", "subText": "Staff accounts & access rights control", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete", "assign"]}, {"module": "Roles & Permissions", "subText": "Permission template matrix & access configuration", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false, "approve": false}, "allowedActions": ["view", "create", "edit", "delete", "assign", "approve"]}, {"module": "Academic Masters", "subText": "Programs, specializations, and course offerings", "permissions": {"edit": false, "view": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "export"]}, {"module": "Branch Settings", "subText": "Branch profile & system configuration parameters", "permissions": {"edit": false, "view": false}, "allowedActions": ["view", "edit"]}]	c554fa5c-89cb-43b3-a48f-6d8b7e145bf2
4d5c09e5-8769-4512-914b-86574a5afa09	d3b07384-d113-4959-a5d2-fc39f7cf7f86	5ef73fc7-4c86-497a-a1db-e0b3574ec6c6	EMP0035	pavan	r	9663251485	pavan@gmail.com	$argon2id$v=19$m=65536,p=4,t=3$/wLoVEzETCaUsp7rKuInrw$rC5//fHHS61oMwzV6y0lrobJm3G4qzw8omK7aYYGUq4	Counselor	2026-08-03 00:00:00	\N	2026-08-06 07:06:29.33	ACTIVE	2026-08-03 11:57:59.913	2026-08-06 07:06:29.331	\N	[{"module": "Dashboard", "subText": "Dashboard access and overview permissions", "permissions": {"edit": false, "view": true, "export": false}, "allowedActions": ["view", "edit", "export"]}, {"module": "WhatsApp", "subText": "Official WhatsApp messaging & templates", "permissions": {"view": false, "assign": false, "create": false, "export": false}, "allowedActions": ["view", "create", "assign", "export"]}, {"module": "Leads", "subText": "Lead management and assignment parameters", "permissions": {"edit": true, "view": true, "assign": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "assign", "export"]}, {"module": "Follow-ups", "subText": "Follow-up management and log tracking", "permissions": {"edit": false, "view": true, "create": true, "delete": false}, "allowedActions": ["view", "create", "edit", "delete"]}, {"module": "Counseling", "subText": "Counseling & sessions schedule controls", "permissions": {"edit": true, "view": true, "assign": true, "create": true}, "allowedActions": ["view", "create", "edit", "assign"]}, {"module": "Admissions", "subText": "Student application and enrollment portal", "permissions": {"edit": false, "view": false, "create": false, "export": false, "approve": false}, "allowedActions": ["view", "create", "edit", "approve", "export"]}, {"module": "Students", "subText": "Enrolled student directory and profile management", "permissions": {"edit": false, "view": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "export"]}, {"module": "Finance", "subText": "Fee payments, ledger & transaction records", "permissions": {"view": true, "print": false, "export": false, "approve": false}, "allowedActions": ["view", "approve", "export", "print"]}, {"module": "Documents", "subText": "Uploaded student certificates & files", "permissions": {"view": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "delete", "export"]}, {"module": "Communication", "subText": "SMS, Email & WhatsApp messaging logs", "permissions": {"view": false, "assign": false, "create": false, "export": false}, "allowedActions": ["view", "create", "assign", "export"]}, {"module": "Tasks & Calendar", "subText": "Staff schedule, reminders & task tracking", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete", "assign"]}, {"module": "Meetings", "subText": "Campus visits and demo schedules", "permissions": {"edit": false, "view": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete"]}, {"module": "Reports", "subText": "Performance analytics & exportable reports", "permissions": {"view": false, "print": false, "export": false}, "allowedActions": ["view", "export", "print"]}, {"module": "User Management", "subText": "Staff accounts & access rights control", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete", "assign"]}, {"module": "Roles & Permissions", "subText": "Permission template matrix & access configuration", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false, "approve": false}, "allowedActions": ["view", "create", "edit", "delete", "assign", "approve"]}, {"module": "Academic Masters", "subText": "Programs, specializations, and course offerings", "permissions": {"edit": false, "view": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "export"]}, {"module": "Branch Settings", "subText": "Branch profile & system configuration parameters", "permissions": {"edit": false, "view": false}, "allowedActions": ["view", "edit"]}]	c554fa5c-89cb-43b3-a48f-6d8b7e145bf2
fd7adb38-69f7-4844-9f5f-678d6d9034af	d3b07384-d113-4959-a5d2-fc39f7cf7f86	5ef73fc7-4c86-497a-a1db-e0b3574ec6c6	EMP0084	mjinjllnj	y	8522525752	pp@gmail.com	8245d6475d428e9980004225d5c8b4e8ac2526b38254d815ec6abaad24cdc9b6	Accountant	2026-08-04 00:00:00	\N	\N	ACTIVE	2026-08-04 06:37:16.608	2026-08-04 10:30:37.178	\N	[{"module": "Dashboard", "subText": "Dashboard access and overview permissions", "permissions": {"edit": true, "view": true, "export": true}, "allowedActions": ["view", "edit", "export"]}, {"module": "WhatsApp", "subText": "Official WhatsApp messaging & templates", "permissions": {"view": true, "assign": true, "create": true, "export": true}, "allowedActions": ["view", "create", "assign", "export"]}, {"module": "Leads", "subText": "Lead management and assignment parameters", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "assign", "export"]}, {"module": "Follow-ups", "subText": "Follow-up management and log tracking", "permissions": {"edit": false, "view": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete"]}, {"module": "Counseling", "subText": "Counseling & sessions schedule controls", "permissions": {"edit": false, "view": false, "assign": false, "create": false}, "allowedActions": ["view", "create", "edit", "assign"]}, {"module": "Admissions", "subText": "Student application and enrollment portal", "permissions": {"edit": false, "view": false, "create": false, "export": false, "approve": false}, "allowedActions": ["view", "create", "edit", "approve", "export"]}, {"module": "Students", "subText": "Enrolled student directory and profile management", "permissions": {"edit": true, "view": true, "create": true, "delete": true, "export": true}, "allowedActions": ["view", "create", "edit", "delete", "export"]}, {"module": "Finance", "subText": "Fee payments, ledger & transaction records", "permissions": {"view": false, "print": true, "export": true, "approve": true}, "allowedActions": ["view", "approve", "export", "print"]}, {"module": "Documents", "subText": "Uploaded student certificates & files", "permissions": {"view": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "delete", "export"]}, {"module": "Communication", "subText": "SMS, Email & WhatsApp messaging logs", "permissions": {"view": false, "assign": false, "create": false, "export": false}, "allowedActions": ["view", "create", "assign", "export"]}, {"module": "Tasks & Calendar", "subText": "Staff schedule, reminders & task tracking", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete", "assign"]}, {"module": "Meetings", "subText": "Campus visits and demo schedules", "permissions": {"edit": false, "view": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete"]}, {"module": "Reports", "subText": "Performance analytics & exportable reports", "permissions": {"view": false, "print": false, "export": false}, "allowedActions": ["view", "export", "print"]}, {"module": "User Management", "subText": "Staff accounts & access rights control", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete", "assign"]}, {"module": "Roles & Permissions", "subText": "Permission template matrix & access configuration", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false, "approve": false}, "allowedActions": ["view", "create", "edit", "delete", "assign", "approve"]}, {"module": "Academic Masters", "subText": "Programs, specializations, and course offerings", "permissions": {"edit": false, "view": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "export"]}, {"module": "Branch Settings", "subText": "Branch profile & system configuration parameters", "permissions": {"edit": false, "view": false}, "allowedActions": ["view", "edit"]}]	8f407430-9d14-4e95-8108-ac21a489bbdf
47f0ce38-610d-4b9a-9454-79cb5bfcfe6e	d3b07384-d113-4959-a5d2-fc39f7cf7f86	5ef73fc7-4c86-497a-a1db-e0b3574ec6c6	EMP0098	pqr	gh	9148075100	mm@gmail.com	e8fae21baeb4510bcc25fd8368580a338a571acb7bb9d123e257657e86ba63cd	Counselor	2026-08-06 00:00:00	\N	\N	ACTIVE	2026-08-04 06:19:10.916	2026-08-06 07:01:02.731	\N	[{"module": "Dashboard", "subText": "Dashboard access and overview permissions", "permissions": {"edit": true, "view": true, "export": true}, "allowedActions": ["view", "edit", "export"]}, {"module": "WhatsApp", "subText": "Official WhatsApp messaging & templates", "permissions": {"view": false, "assign": false, "create": false, "export": false}, "allowedActions": ["view", "create", "assign", "export"]}, {"module": "Leads", "subText": "Lead management and assignment parameters", "permissions": {"edit": true, "view": true, "assign": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "assign", "export"]}, {"module": "Follow-ups", "subText": "Follow-up management and log tracking", "permissions": {"edit": true, "view": true, "create": true, "delete": true}, "allowedActions": ["view", "create", "edit", "delete"]}, {"module": "Counseling", "subText": "Counseling & sessions schedule controls", "permissions": {"edit": true, "view": true, "assign": true, "create": true}, "allowedActions": ["view", "create", "edit", "assign"]}, {"module": "Admissions", "subText": "Student application and enrollment portal", "permissions": {"edit": false, "view": false, "create": false, "export": false, "approve": false}, "allowedActions": ["view", "create", "edit", "approve", "export"]}, {"module": "Students", "subText": "Enrolled student directory and profile management", "permissions": {"edit": false, "view": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "export"]}, {"module": "Finance", "subText": "Fee payments, ledger & transaction records", "permissions": {"view": false, "print": false, "export": false, "approve": false}, "allowedActions": ["view", "approve", "export", "print"]}, {"module": "Documents", "subText": "Uploaded student certificates & files", "permissions": {"view": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "delete", "export"]}, {"module": "Communication", "subText": "SMS, Email & WhatsApp messaging logs", "permissions": {"view": false, "assign": false, "create": false, "export": false}, "allowedActions": ["view", "create", "assign", "export"]}, {"module": "Tasks & Calendar", "subText": "Staff schedule, reminders & task tracking", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete", "assign"]}, {"module": "Meetings", "subText": "Campus visits and demo schedules", "permissions": {"edit": false, "view": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete"]}, {"module": "Reports", "subText": "Performance analytics & exportable reports", "permissions": {"view": false, "print": false, "export": false}, "allowedActions": ["view", "export", "print"]}, {"module": "User Management", "subText": "Staff accounts & access rights control", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete", "assign"]}, {"module": "Roles & Permissions", "subText": "Permission template matrix & access configuration", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false, "approve": false}, "allowedActions": ["view", "create", "edit", "delete", "assign", "approve"]}, {"module": "Academic Masters", "subText": "Programs, specializations, and course offerings", "permissions": {"edit": false, "view": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "export"]}, {"module": "Branch Settings", "subText": "Branch profile & system configuration parameters", "permissions": {"edit": false, "view": false}, "allowedActions": ["view", "edit"]}]	c554fa5c-89cb-43b3-a48f-6d8b7e145bf2
a02e7071-63be-465a-8477-7cf662d26085	d3b07384-d113-4959-a5d2-fc39f7cf7f86	5ef73fc7-4c86-497a-a1db-e0b3574ec6c6	EMP0060	prabhas	k	7026496890	prabhas@gmail.com	$argon2id$v=19$m=65536,p=4,t=3$m+zvw9qfFL4hgzP9rnfovQ$xK4EDuENru8ZTWAGvfJYu8YhBd0susmDX7hdCBpetzM	Counselor	2026-08-04 00:00:00	\N	2026-08-04 18:02:17.116	ACTIVE	2026-08-04 13:43:55.201	2026-08-04 18:02:17.117	\N	[{"module": "Dashboard", "subText": "Dashboard access and overview permissions", "permissions": {"edit": false, "view": true, "export": false}, "allowedActions": ["view", "edit", "export"]}, {"module": "WhatsApp", "subText": "Official WhatsApp messaging & templates", "permissions": {"view": false, "assign": false, "create": false, "export": false}, "allowedActions": ["view", "create", "assign", "export"]}, {"module": "Leads", "subText": "Lead management and assignment parameters", "permissions": {"edit": true, "view": true, "assign": true, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "assign", "export"]}, {"module": "Follow-ups", "subText": "Follow-up management and log tracking", "permissions": {"edit": true, "view": true, "create": true, "delete": false}, "allowedActions": ["view", "create", "edit", "delete"]}, {"module": "Counseling", "subText": "Counseling & sessions schedule controls", "permissions": {"edit": true, "view": true, "assign": false, "create": true}, "allowedActions": ["view", "create", "edit", "assign"]}, {"module": "Admissions", "subText": "Student application and enrollment portal", "permissions": {"edit": false, "view": false, "create": false, "export": false, "approve": false}, "allowedActions": ["view", "create", "edit", "approve", "export"]}, {"module": "Students", "subText": "Enrolled student directory and profile management", "permissions": {"edit": false, "view": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "export"]}, {"module": "Finance", "subText": "Fee payments, ledger & transaction records", "permissions": {"view": false, "print": false, "export": false, "approve": false}, "allowedActions": ["view", "approve", "export", "print"]}, {"module": "Documents", "subText": "Uploaded student certificates & files", "permissions": {"view": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "delete", "export"]}, {"module": "Communication", "subText": "SMS, Email & WhatsApp messaging logs", "permissions": {"view": false, "assign": false, "create": false, "export": false}, "allowedActions": ["view", "create", "assign", "export"]}, {"module": "Tasks & Calendar", "subText": "Staff schedule, reminders & task tracking", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete", "assign"]}, {"module": "Meetings", "subText": "Campus visits and demo schedules", "permissions": {"edit": true, "view": true, "create": true, "delete": false}, "allowedActions": ["view", "create", "edit", "delete"]}, {"module": "Reports", "subText": "Performance analytics & exportable reports", "permissions": {"view": false, "print": false, "export": false}, "allowedActions": ["view", "export", "print"]}, {"module": "User Management", "subText": "Staff accounts & access rights control", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete", "assign"]}, {"module": "Roles & Permissions", "subText": "Permission template matrix & access configuration", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false, "approve": false}, "allowedActions": ["view", "create", "edit", "delete", "assign", "approve"]}, {"module": "Academic Masters", "subText": "Programs, specializations, and course offerings", "permissions": {"edit": false, "view": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "export"]}, {"module": "Branch Settings", "subText": "Branch profile & system configuration parameters", "permissions": {"edit": false, "view": false}, "allowedActions": ["view", "edit"]}]	c554fa5c-89cb-43b3-a48f-6d8b7e145bf2
0d392bf9-54db-46e5-b8a9-35c1b3c2dc00	d3b07384-d113-4959-a5d2-fc39f7cf7f86	\N	EMP0025	venkat	g	9876543213	venkat@gmail.com	$argon2id$v=19$m=65536,p=4,t=3$bmKQxRnLlmgAZWR17s/ZmQ$GortadD/f2w6TAZUBPEdPUB2Fg0wrx/2SG1g2npLEkA	Branch Admin	2026-08-04 00:00:00	\N	2026-08-05 19:59:17.855	ACTIVE	2026-08-04 10:45:35.744	2026-08-05 19:59:17.857	\N	[{"module": "Dashboard", "subText": "Dashboard access and overview permissions", "permissions": {"edit": true, "view": true, "export": true}, "allowedActions": ["view", "edit", "export"]}, {"module": "WhatsApp", "subText": "Official WhatsApp messaging & templates", "permissions": {"view": true, "assign": true, "create": true, "export": true}, "allowedActions": ["view", "create", "assign", "export"]}, {"module": "Leads", "subText": "Lead management and assignment parameters", "permissions": {"edit": true, "view": true, "assign": true, "create": true, "delete": true, "export": true}, "allowedActions": ["view", "create", "edit", "delete", "assign", "export"]}, {"module": "Follow-ups", "subText": "Follow-up management and log tracking", "permissions": {"edit": true, "view": true, "create": true, "delete": true}, "allowedActions": ["view", "create", "edit", "delete"]}, {"module": "Counseling", "subText": "Counseling & sessions schedule controls", "permissions": {"edit": true, "view": true, "assign": true, "create": true}, "allowedActions": ["view", "create", "edit", "assign"]}, {"module": "Admissions", "subText": "Student application and enrollment portal", "permissions": {"edit": true, "view": true, "create": true, "export": true, "approve": true}, "allowedActions": ["view", "create", "edit", "approve", "export"]}, {"module": "Students", "subText": "Enrolled student directory and profile management", "permissions": {"edit": true, "view": true, "create": true, "delete": true, "export": true}, "allowedActions": ["view", "create", "edit", "delete", "export"]}, {"module": "Finance", "subText": "Fee payments, ledger & transaction records", "permissions": {"view": true, "print": true, "export": true, "approve": true}, "allowedActions": ["view", "approve", "export", "print"]}, {"module": "Documents", "subText": "Uploaded student certificates & files", "permissions": {"view": true, "create": true, "delete": true, "export": true}, "allowedActions": ["view", "create", "delete", "export"]}, {"module": "Communication", "subText": "SMS, Email & WhatsApp messaging logs", "permissions": {"view": true, "assign": true, "create": true, "export": true}, "allowedActions": ["view", "create", "assign", "export"]}, {"module": "Tasks & Calendar", "subText": "Staff schedule, reminders & task tracking", "permissions": {"edit": true, "view": true, "assign": true, "create": true, "delete": true}, "allowedActions": ["view", "create", "edit", "delete", "assign"]}, {"module": "Meetings", "subText": "Campus visits and demo schedules", "permissions": {"edit": true, "view": true, "create": true, "delete": true}, "allowedActions": ["view", "create", "edit", "delete"]}, {"module": "Reports", "subText": "Performance analytics & exportable reports", "permissions": {"view": true, "print": true, "export": true}, "allowedActions": ["view", "export", "print"]}, {"module": "User Management", "subText": "Staff accounts & access rights control", "permissions": {"edit": true, "view": true, "assign": true, "create": true, "delete": true}, "allowedActions": ["view", "create", "edit", "delete", "assign"]}, {"module": "Roles & Permissions", "subText": "Permission template matrix & access configuration", "permissions": {"edit": true, "view": true, "assign": true, "create": true, "delete": true, "approve": true}, "allowedActions": ["view", "create", "edit", "delete", "assign", "approve"]}, {"module": "Academic Masters", "subText": "Programs, specializations, and course offerings", "permissions": {"edit": true, "view": true, "create": true, "delete": true, "export": true}, "allowedActions": ["view", "create", "edit", "delete", "export"]}, {"module": "Branch Settings", "subText": "Branch profile & system configuration parameters", "permissions": {"edit": true, "view": true}, "allowedActions": ["view", "edit"]}]	244242a9-9e35-4938-a7ed-865209b1a091
0fa5cc28-29c5-4cfb-a086-550d8c65c9a5	d3b07384-d113-4959-a5d2-fc39f7cf7f86	\N	EMP0059	arun	 kumar	7026496890	arun@gmail.com	$argon2id$v=19$m=65536,p=4,t=3$4NNGe4k/aTzzPeGuEXAePw$vOTo9vH5YHEs6v3697HrLkSoLWraDzKSc8Oe6ANKnjI	Telecaller	2026-07-30 00:00:00	\N	\N	ACTIVE	2026-07-23 10:09:41.334	2026-08-04 10:15:44.037	\N	[{"module": "Dashboard", "subText": "Dashboard access and overview permissions", "permissions": {"view": false, "export": false}, "allowedActions": ["view", "export"]}, {"module": "Leads", "subText": "Lead management and assignment parameters", "permissions": {"edit": true, "view": true, "assign": false, "create": true, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "assign", "export"]}, {"module": "Follow-ups", "subText": "Follow-up management and log tracking", "permissions": {"edit": true, "view": true, "create": true, "delete": false}, "allowedActions": ["view", "create", "edit", "delete"]}]	225ee1ee-02be-4e92-8401-03efa593a9cf
22ea3f7d-818f-423b-b3e0-aebbe489ccb6	d3b07384-d113-4959-a5d2-fc39f7cf7f86	\N	EMP0022	raju	s	7026496890	raju@gmail.com	e8fae21baeb4510bcc25fd8368580a338a571acb7bb9d123e257657e86ba63cd	Telecaller	2026-08-01 00:00:00	\N	\N	ACTIVE	2026-08-01 17:53:27.22	2026-08-01 17:54:37.688	\N	[{"module": "Dashboard", "subText": "Dashboard access and overview permissions", "permissions": {"edit": false, "view": true, "export": false}, "allowedActions": ["view", "edit", "export"]}, {"module": "WhatsApp", "subText": "Official WhatsApp messaging & templates", "permissions": {"view": false, "assign": false, "create": false, "export": false}, "allowedActions": ["view", "create", "assign", "export"]}, {"module": "Leads", "subText": "Lead management and assignment parameters", "permissions": {"edit": true, "view": true, "assign": false, "create": true, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "assign", "export"]}, {"module": "Follow-ups", "subText": "Follow-up management and log tracking", "permissions": {"edit": true, "view": true, "create": true, "delete": false}, "allowedActions": ["view", "create", "edit", "delete"]}, {"module": "Counseling", "subText": "Counseling & sessions schedule controls", "permissions": {"edit": false, "view": false, "assign": false, "create": false}, "allowedActions": ["view", "create", "edit", "assign"]}, {"module": "Meetings", "subText": "Campus visits and demo schedules", "permissions": {"edit": false, "view": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete"]}, {"module": "Admissions", "subText": "Student application and enrollment portal", "permissions": {"edit": false, "view": false, "create": false, "export": false, "approve": false}, "allowedActions": ["view", "create", "edit", "approve", "export"]}, {"module": "Students", "subText": "Enrolled student directory and profile management", "permissions": {"edit": false, "view": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "export"]}, {"module": "Finance", "subText": "Fee payments, ledger & transaction records", "permissions": {"view": false, "print": false, "export": false, "approve": false}, "allowedActions": ["view", "approve", "export", "print"]}, {"module": "Documents", "subText": "Uploaded student certificates & files", "permissions": {"view": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "delete", "export"]}, {"module": "Communication", "subText": "SMS, Email & WhatsApp messaging logs", "permissions": {"view": false, "assign": false, "create": false, "export": false}, "allowedActions": ["view", "create", "assign", "export"]}, {"module": "Tasks & Calendar", "subText": "Staff schedule, reminders & task tracking", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete", "assign"]}, {"module": "Reports", "subText": "Performance analytics & exportable reports", "permissions": {"view": false, "print": false, "export": false}, "allowedActions": ["view", "export", "print"]}, {"module": "User Management", "subText": "Staff accounts & access rights control", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete", "assign"]}, {"module": "Roles & Permissions", "subText": "Permission template matrix & access configuration", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false, "approve": false}, "allowedActions": ["view", "create", "edit", "delete", "assign", "approve"]}, {"module": "Academic Masters", "subText": "Programs, specializations, and course offerings", "permissions": {"edit": false, "view": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "export"]}, {"module": "Branch Settings", "subText": "Branch profile & system configuration parameters", "permissions": {"edit": false, "view": false}, "allowedActions": ["view", "edit"]}]	225ee1ee-02be-4e92-8401-03efa593a9cf
bfefb561-0f3f-4353-bbe6-c07569904159	d3b07384-d113-4959-a5d2-fc39f7cf7f86	\N	EMP0078	shiva	k	7026496890	shiva@gmail.com	e8fae21baeb4510bcc25fd8368580a338a571acb7bb9d123e257657e86ba63cd	Telecaller	2026-08-03 00:00:00	\N	\N	ACTIVE	2026-08-01 17:55:22.712	2026-08-03 17:46:34.146	\N	[{"module": "Dashboard", "subText": "Dashboard access and overview permissions", "permissions": {"edit": false, "view": true, "export": false}, "allowedActions": ["view", "edit", "export"]}, {"module": "WhatsApp", "subText": "Official WhatsApp messaging & templates", "permissions": {"view": false, "assign": false, "create": false, "export": false}, "allowedActions": ["view", "create", "assign", "export"]}, {"module": "Leads", "subText": "Lead management and assignment parameters", "permissions": {"edit": true, "view": true, "assign": false, "create": true, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "assign", "export"]}, {"module": "Follow-ups", "subText": "Follow-up management and log tracking", "permissions": {"edit": true, "view": true, "create": true, "delete": false}, "allowedActions": ["view", "create", "edit", "delete"]}, {"module": "Counseling", "subText": "Counseling & sessions schedule controls", "permissions": {"edit": false, "view": false, "assign": false, "create": false}, "allowedActions": ["view", "create", "edit", "assign"]}, {"module": "Admissions", "subText": "Student application and enrollment portal", "permissions": {"edit": false, "view": false, "create": false, "export": false, "approve": false}, "allowedActions": ["view", "create", "edit", "approve", "export"]}, {"module": "Students", "subText": "Enrolled student directory and profile management", "permissions": {"edit": false, "view": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "export"]}, {"module": "Finance", "subText": "Fee payments, ledger & transaction records", "permissions": {"view": false, "print": false, "export": false, "approve": false}, "allowedActions": ["view", "approve", "export", "print"]}, {"module": "Documents", "subText": "Uploaded student certificates & files", "permissions": {"view": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "delete", "export"]}, {"module": "Communication", "subText": "SMS, Email & WhatsApp messaging logs", "permissions": {"view": false, "assign": false, "create": false, "export": false}, "allowedActions": ["view", "create", "assign", "export"]}, {"module": "Tasks & Calendar", "subText": "Staff schedule, reminders & task tracking", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete", "assign"]}, {"module": "Meetings", "subText": "Campus visits and demo schedules", "permissions": {"edit": false, "view": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete"]}, {"module": "Reports", "subText": "Performance analytics & exportable reports", "permissions": {"view": false, "print": false, "export": false}, "allowedActions": ["view", "export", "print"]}, {"module": "User Management", "subText": "Staff accounts & access rights control", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete", "assign"]}, {"module": "Roles & Permissions", "subText": "Permission template matrix & access configuration", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false, "approve": false}, "allowedActions": ["view", "create", "edit", "delete", "assign", "approve"]}, {"module": "Academic Masters", "subText": "Programs, specializations, and course offerings", "permissions": {"edit": false, "view": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "export"]}, {"module": "Branch Settings", "subText": "Branch profile & system configuration parameters", "permissions": {"edit": false, "view": false}, "allowedActions": ["view", "edit"]}]	225ee1ee-02be-4e92-8401-03efa593a9cf
5b727635-e609-48ae-813e-412f50b94e68	d3b07384-d113-4959-a5d2-fc39f7cf7f86	\N	EMP0023	manoj	k	7026496890	manoj@gmail.com	e8fae21baeb4510bcc25fd8368580a338a571acb7bb9d123e257657e86ba63cd	Accountant	2026-08-03 00:00:00	\N	\N	ACTIVE	2026-08-03 17:49:37.449	2026-08-03 17:49:37.449	\N	[{"module": "Dashboard", "subText": "Dashboard access and overview permissions", "permissions": {"edit": true, "view": true, "export": true}, "allowedActions": ["view", "edit", "export"]}, {"module": "WhatsApp", "subText": "Official WhatsApp messaging & templates", "permissions": {"view": true, "assign": true, "create": true, "export": true}, "allowedActions": ["view", "create", "assign", "export"]}, {"module": "Leads", "subText": "Lead management and assignment parameters", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "assign", "export"]}, {"module": "Follow-ups", "subText": "Follow-up management and log tracking", "permissions": {"edit": false, "view": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete"]}, {"module": "Counseling", "subText": "Counseling & sessions schedule controls", "permissions": {"edit": false, "view": false, "assign": false, "create": false}, "allowedActions": ["view", "create", "edit", "assign"]}, {"module": "Admissions", "subText": "Student application and enrollment portal", "permissions": {"edit": false, "view": false, "create": false, "export": false, "approve": false}, "allowedActions": ["view", "create", "edit", "approve", "export"]}, {"module": "Students", "subText": "Enrolled student directory and profile management", "permissions": {"edit": true, "view": true, "create": true, "delete": true, "export": true}, "allowedActions": ["view", "create", "edit", "delete", "export"]}, {"module": "Finance", "subText": "Fee payments, ledger & transaction records", "permissions": {"view": true, "print": true, "export": true, "approve": true}, "allowedActions": ["view", "approve", "export", "print"]}, {"module": "Documents", "subText": "Uploaded student certificates & files", "permissions": {"view": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "delete", "export"]}, {"module": "Communication", "subText": "SMS, Email & WhatsApp messaging logs", "permissions": {"view": false, "assign": false, "create": false, "export": false}, "allowedActions": ["view", "create", "assign", "export"]}, {"module": "Tasks & Calendar", "subText": "Staff schedule, reminders & task tracking", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete", "assign"]}, {"module": "Meetings", "subText": "Campus visits and demo schedules", "permissions": {"edit": false, "view": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete"]}, {"module": "Reports", "subText": "Performance analytics & exportable reports", "permissions": {"view": false, "print": false, "export": false}, "allowedActions": ["view", "export", "print"]}, {"module": "User Management", "subText": "Staff accounts & access rights control", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete", "assign"]}, {"module": "Roles & Permissions", "subText": "Permission template matrix & access configuration", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false, "approve": false}, "allowedActions": ["view", "create", "edit", "delete", "assign", "approve"]}, {"module": "Academic Masters", "subText": "Programs, specializations, and course offerings", "permissions": {"edit": false, "view": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "export"]}, {"module": "Branch Settings", "subText": "Branch profile & system configuration parameters", "permissions": {"edit": false, "view": false}, "allowedActions": ["view", "edit"]}]	8f407430-9d14-4e95-8108-ac21a489bbdf
3f020d83-4742-40e5-862a-ce47b1c645ba	d3b07384-d113-4959-a5d2-fc39f7cf7f86	5ef73fc7-4c86-497a-a1db-e0b3574ec6c6	EMP0024	chethan	s	09148075100	chethan@gmail.com	$argon2id$v=19$m=65536,p=4,t=3$VUEJvU/1gzLZM1poyuY6ow$6hLvlCSSMi+yh8+Eodv+baAe1WreaHf+USZUAR2w1KI	Branch Admin	2026-08-01 00:00:00	\N	2026-08-06 07:11:23.287	ACTIVE	2026-08-01 17:57:28.788	2026-08-06 07:11:23.289	\N	[{"module": "Dashboard", "subText": "Dashboard access and overview permissions", "permissions": {"edit": true, "view": true, "export": true}, "allowedActions": ["view", "edit", "export"]}, {"module": "WhatsApp", "subText": "Official WhatsApp messaging & templates", "permissions": {"view": true, "assign": true, "create": true, "export": true}, "allowedActions": ["view", "create", "assign", "export"]}, {"module": "Leads", "subText": "Lead management and assignment parameters", "permissions": {"edit": true, "view": true, "assign": true, "create": true, "delete": true, "export": true}, "allowedActions": ["view", "create", "edit", "delete", "assign", "export"]}, {"module": "Follow-ups", "subText": "Follow-up management and log tracking", "permissions": {"edit": true, "view": true, "create": true, "delete": true}, "allowedActions": ["view", "create", "edit", "delete"]}, {"module": "Counseling", "subText": "Counseling & sessions schedule controls", "permissions": {"edit": true, "view": true, "assign": true, "create": true}, "allowedActions": ["view", "create", "edit", "assign"]}, {"module": "Meetings", "subText": "Campus visits and demo schedules", "permissions": {"edit": true, "view": true, "create": true, "delete": true}, "allowedActions": ["view", "create", "edit", "delete"]}, {"module": "Admissions", "subText": "Student application and enrollment portal", "permissions": {"edit": true, "view": true, "create": true, "export": true, "approve": true}, "allowedActions": ["view", "create", "edit", "approve", "export"]}, {"module": "Students", "subText": "Enrolled student directory and profile management", "permissions": {"edit": true, "view": true, "create": true, "delete": true, "export": true}, "allowedActions": ["view", "create", "edit", "delete", "export"]}, {"module": "Finance", "subText": "Fee payments, ledger & transaction records", "permissions": {"view": true, "print": true, "export": true, "approve": true}, "allowedActions": ["view", "approve", "export", "print"]}, {"module": "Documents", "subText": "Uploaded student certificates & files", "permissions": {"view": true, "create": true, "delete": true, "export": true}, "allowedActions": ["view", "create", "delete", "export"]}, {"module": "Communication", "subText": "SMS, Email & WhatsApp messaging logs", "permissions": {"view": true, "assign": true, "create": true, "export": true}, "allowedActions": ["view", "create", "assign", "export"]}, {"module": "Tasks & Calendar", "subText": "Staff schedule, reminders & task tracking", "permissions": {"edit": true, "view": true, "assign": true, "create": true, "delete": true}, "allowedActions": ["view", "create", "edit", "delete", "assign"]}, {"module": "Reports", "subText": "Performance analytics & exportable reports", "permissions": {"view": true, "print": true, "export": true}, "allowedActions": ["view", "export", "print"]}, {"module": "User Management", "subText": "Staff accounts & access rights control", "permissions": {"edit": true, "view": true, "assign": true, "create": true, "delete": true}, "allowedActions": ["view", "create", "edit", "delete", "assign"]}, {"module": "Roles & Permissions", "subText": "Permission template matrix & access configuration", "permissions": {"edit": true, "view": true, "assign": true, "create": true, "delete": true, "approve": true}, "allowedActions": ["view", "create", "edit", "delete", "assign", "approve"]}, {"module": "Academic Masters", "subText": "Programs, specializations, and course offerings", "permissions": {"edit": true, "view": true, "create": true, "delete": true, "export": true}, "allowedActions": ["view", "create", "edit", "delete", "export"]}, {"module": "Branch Settings", "subText": "Branch profile & system configuration parameters", "permissions": {"edit": true, "view": true}, "allowedActions": ["view", "edit"]}]	244242a9-9e35-4938-a7ed-865209b1a091
497066ed-33e2-404f-af7f-410b5c95a3f6	d3b07384-d113-4959-a5d2-fc39f7cf7f86	5ef73fc7-4c86-497a-a1db-e0b3574ec6c6	EMP0062	yashu	c k	7894563210	yashu@gmail.com	$argon2id$v=19$m=65536,p=4,t=3$qkqmyNbJKmVS3WLOdnKgog$/nB2bL21ndPGmxdcQ7hIKgP/r+f4hqe2CUlsTknEpcI	Telecaller	2026-07-25 00:00:00	\N	2026-08-05 18:34:34.057	ACTIVE	2026-07-24 06:29:08.949	2026-08-05 18:34:34.059	\N	[{"module": "Dashboard", "subText": "Dashboard access and overview permissions", "permissions": {"edit": false, "view": true, "export": true}, "allowedActions": ["view", "edit", "export"]}, {"module": "WhatsApp", "subText": "Official WhatsApp messaging & templates", "permissions": {"view": false, "assign": false, "create": false, "export": false}, "allowedActions": ["view", "create", "assign", "export"]}, {"module": "Leads", "subText": "Lead management and assignment parameters", "permissions": {"edit": true, "view": true, "assign": true, "create": true, "delete": true, "export": true}, "allowedActions": ["view", "create", "edit", "delete", "assign", "export"]}, {"module": "Follow-ups", "subText": "Follow-up management and log tracking", "permissions": {"edit": false, "view": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete"]}, {"module": "Counseling", "subText": "Counseling & sessions schedule controls", "permissions": {"edit": false, "view": false, "assign": false, "create": false}, "allowedActions": ["view", "create", "edit", "assign"]}, {"module": "Meetings", "subText": "Campus visits and demo schedules", "permissions": {"edit": false, "view": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete"]}, {"module": "Admissions", "subText": "Student application and enrollment portal", "permissions": {"edit": false, "view": false, "create": false, "export": false, "approve": false}, "allowedActions": ["view", "create", "edit", "approve", "export"]}, {"module": "Students", "subText": "Enrolled student directory and profile management", "permissions": {"edit": false, "view": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "export"]}, {"module": "Finance", "subText": "Fee payments, ledger & transaction records", "permissions": {"print": false, "export": false, "approve": false}, "allowedActions": ["approve", "export", "print"]}, {"module": "Documents", "subText": "Uploaded student certificates & files", "permissions": {"view": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "delete", "export"]}, {"module": "Communication", "subText": "SMS, Email & WhatsApp messaging logs", "permissions": {"view": false, "assign": false, "create": false, "export": false}, "allowedActions": ["view", "create", "assign", "export"]}, {"module": "Tasks & Calendar", "subText": "Staff schedule, reminders & task tracking", "permissions": {"edit": false, "view": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete"]}, {"module": "Reports", "subText": "Performance analytics & exportable reports", "permissions": {"view": false, "print": false, "export": false}, "allowedActions": ["view", "export", "print"]}, {"module": "User Management", "subText": "Staff accounts & access rights control", "permissions": {"edit": false, "view": false, "assign": false, "create": false, "delete": false}, "allowedActions": ["view", "create", "edit", "delete", "assign"]}, {"module": "Roles & Permissions", "subText": "Permission template matrix & access configuration", "permissions": {"edit": false, "view": false, "create": false, "delete": false, "approve": false}, "allowedActions": ["view", "create", "edit", "delete", "approve"]}, {"module": "Academic Masters", "subText": "Programs, specializations, and course offerings", "permissions": {"edit": false, "view": false, "create": false, "delete": false, "export": false}, "allowedActions": ["view", "create", "edit", "delete", "export"]}, {"module": "Branch Settings", "subText": "Branch profile & system configuration parameters", "permissions": {"edit": false, "view": false}, "allowedActions": ["view", "edit"]}]	225ee1ee-02be-4e92-8401-03efa593a9cf
\.


--
-- Name: _prisma_migrations _prisma_migrations_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public._prisma_migrations
    ADD CONSTRAINT _prisma_migrations_pkey PRIMARY KEY (id);


--
-- Name: branches branches_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.branches
    ADD CONSTRAINT branches_pkey PRIMARY KEY (id);


--
-- Name: organizations organizations_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.organizations
    ADD CONSTRAINT organizations_pkey PRIMARY KEY (id);


--
-- Name: permission_templates permission_templates_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.permission_templates
    ADD CONSTRAINT permission_templates_pkey PRIMARY KEY (id);


--
-- Name: permissions permissions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.permissions
    ADD CONSTRAINT permissions_pkey PRIMARY KEY (id);


--
-- Name: system_modules system_modules_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.system_modules
    ADD CONSTRAINT system_modules_pkey PRIMARY KEY (id);


--
-- Name: user_activity_logs user_activity_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_activity_logs
    ADD CONSTRAINT user_activity_logs_pkey PRIMARY KEY (id);


--
-- Name: user_documents user_documents_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_documents
    ADD CONSTRAINT user_documents_pkey PRIMARY KEY (id);


--
-- Name: user_sessions user_sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_sessions
    ADD CONSTRAINT user_sessions_pkey PRIMARY KEY (id);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: idx_activity_user; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_activity_user ON public.user_activity_logs USING btree (user_id);


--
-- Name: idx_branch_org; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_branch_org ON public.branches USING btree (organization_id);


--
-- Name: idx_branch_status; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_branch_status ON public.branches USING btree (status);


--
-- Name: idx_document_user; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_document_user ON public.user_documents USING btree (user_id);


--
-- Name: idx_permission_module; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_permission_module ON public.permissions USING btree (module_id);


--
-- Name: idx_permission_status; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_permission_status ON public.permissions USING btree (status);


--
-- Name: idx_permission_template_status; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_permission_template_status ON public.permission_templates USING btree (status);


--
-- Name: idx_session_user; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_session_user ON public.user_sessions USING btree (user_id);


--
-- Name: idx_user_branch; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_user_branch ON public.users USING btree (branch_id);


--
-- Name: idx_user_org; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_user_org ON public.users USING btree (organization_id);


--
-- Name: idx_user_perm_template; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_user_perm_template ON public.users USING btree (permission_template_id);


--
-- Name: idx_user_status; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_user_status ON public.users USING btree (status);


--
-- Name: organizations_organization_code_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX organizations_organization_code_key ON public.organizations USING btree (organization_code);


--
-- Name: permission_templates_name_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX permission_templates_name_key ON public.permission_templates USING btree (name);


--
-- Name: permissions_action_key_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX permissions_action_key_key ON public.permissions USING btree (action_key);


--
-- Name: system_modules_name_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX system_modules_name_key ON public.system_modules USING btree (name);


--
-- Name: users_email_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX users_email_key ON public.users USING btree (email);


--
-- Name: users_employee_code_key; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX users_employee_code_key ON public.users USING btree (employee_code);


--
-- Name: user_activity_logs fk_activity_user; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_activity_logs
    ADD CONSTRAINT fk_activity_user FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: branches fk_branch_org; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.branches
    ADD CONSTRAINT fk_branch_org FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON DELETE CASCADE;


--
-- Name: user_documents fk_document_user; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_documents
    ADD CONSTRAINT fk_document_user FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: permissions fk_permission_module; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.permissions
    ADD CONSTRAINT fk_permission_module FOREIGN KEY (module_id) REFERENCES public.system_modules(id) ON DELETE CASCADE;


--
-- Name: user_sessions fk_session_user; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_sessions
    ADD CONSTRAINT fk_session_user FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: users fk_user_branch; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT fk_user_branch FOREIGN KEY (branch_id) REFERENCES public.branches(id) ON DELETE SET NULL;


--
-- Name: users fk_user_org; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT fk_user_org FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON DELETE CASCADE;


--
-- Name: users fk_user_permission_template; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT fk_user_permission_template FOREIGN KEY (permission_template_id) REFERENCES public.permission_templates(id) ON DELETE SET NULL;


--
-- PostgreSQL database dump complete
--

\unrestrict czUicAiXOPQ9IzziS4GihMhrmqxTexyHE9fMtERgrRsnAFjcLlpF1rzC326MyEH

