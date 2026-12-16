--
-- PostgreSQL database dump
--

\restrict 7DpDqKGo61MjbBAZeJrz7apCq6FNfRk2OR9aFqDbea6Syle0xd6dde4etAPdcMS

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

\unrestrict 7DpDqKGo61MjbBAZeJrz7apCq6FNfRk2OR9aFqDbea6Syle0xd6dde4etAPdcMS

