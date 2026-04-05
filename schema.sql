--
-- PostgreSQL database dump
--


-- Dumped from database version 16.10
-- Dumped by pg_dump version 16.10

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: alert_rules; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.alert_rules (
    id character varying(100) NOT NULL,
    field character varying(50) NOT NULL,
    rule_type character varying(20) NOT NULL,
    min_value real,
    max_value real,
    severity character varying(20) NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    action_policy text NOT NULL
);


--
-- Name: alerts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.alerts (
    id character varying(100) NOT NULL,
    type character varying(50) NOT NULL,
    severity character varying(20) NOT NULL,
    pond_id character varying(10) NOT NULL,
    message text NOT NULL,
    status character varying(20) DEFAULT 'OPEN'::character varying NOT NULL,
    assigned_to character varying(50),
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    resolved_at timestamp without time zone
);


--
-- Name: audit_logs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.audit_logs (
    id character varying(100) NOT NULL,
    "timestamp" timestamp without time zone DEFAULT now() NOT NULL,
    user_id character varying(36) NOT NULL,
    username character varying(50) NOT NULL,
    action character varying(50) NOT NULL,
    entity_type character varying(50) NOT NULL,
    entity_id character varying(100) NOT NULL,
    changes jsonb DEFAULT '{}'::jsonb NOT NULL
);


--
-- Name: daily_report_feed_types; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.daily_report_feed_types (
    id character varying(100) NOT NULL,
    daily_report_id character varying(100) NOT NULL,
    feed_type_code character varying(50) NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: daily_reports; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.daily_reports (
    id character varying(100) NOT NULL,
    pond_id character varying(10) NOT NULL,
    date character varying(10) NOT NULL,
    doc integer NOT NULL,
    size_g real NOT NULL,
    adg_g_per_day real NOT NULL,
    food_amount real NOT NULL,
    number_of_feed integer NOT NULL,
    feed_type_key character varying(50),
    health_status character varying(20) DEFAULT 'GOOD'::character varying NOT NULL,
    mortality_kg real DEFAULT 0 NOT NULL,
    dissolved_oxygen real NOT NULL,
    temperature real NOT NULL,
    ph real NOT NULL,
    salinity real,
    turbidity real,
    treatments jsonb DEFAULT '[]'::jsonb NOT NULL,
    supplements jsonb DEFAULT '[]'::jsonb NOT NULL,
    diagnoses jsonb DEFAULT '[]'::jsonb NOT NULL,
    attachments jsonb DEFAULT '[]'::jsonb,
    observations text,
    submitted_by character varying(50) NOT NULL,
    submitted_at timestamp without time zone DEFAULT now() NOT NULL,
    harvested_amount_kg real DEFAULT 0,
    no2_mg_l real,
    nh3_mg_l real,
    calcium_mg_l real,
    magnesium_mg_l real,
    potassium_mg_l real,
    alkalinity_mg_l real,
    water_change_percent real
);


--
-- Name: diagnoses; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.diagnoses (
    id character varying(100) NOT NULL,
    pond_id character varying(10) NOT NULL,
    doc integer NOT NULL,
    type_key character varying(50) NOT NULL,
    type_name character varying(100) NOT NULL,
    severity character varying(20) NOT NULL,
    description text NOT NULL,
    description_vi text NOT NULL,
    diagnosed_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: diagnosis_types; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.diagnosis_types (
    key character varying(50) NOT NULL,
    name_en character varying(100) NOT NULL,
    name_vi character varying(100) NOT NULL,
    symptoms text NOT NULL,
    description text NOT NULL
);


--
-- Name: feed_additives; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.feed_additives (
    key character varying(50) NOT NULL,
    name_en character varying(100) NOT NULL,
    name_vi character varying(100) NOT NULL,
    category character varying(50) NOT NULL,
    description text NOT NULL
);


--
-- Name: feed_types; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.feed_types (
    key character varying(50) NOT NULL,
    name_en character varying(100) NOT NULL,
    name_vi character varying(100) NOT NULL,
    protein integer NOT NULL,
    description text NOT NULL
);


--
-- Name: harvest_summary_settings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.harvest_summary_settings (
    id character varying(50) DEFAULT 'default'::character varying NOT NULL,
    max_photos integer DEFAULT 5 NOT NULL,
    max_videos integer DEFAULT 2 NOT NULL,
    show_total_feed boolean DEFAULT true NOT NULL,
    show_total_mortality boolean DEFAULT true NOT NULL,
    show_biomass boolean DEFAULT true NOT NULL,
    show_water_quality boolean DEFAULT true NOT NULL,
    show_shrimp_type boolean DEFAULT true NOT NULL,
    show_harvest_method boolean DEFAULT true NOT NULL,
    show_date_range boolean DEFAULT true NOT NULL,
    show_notes boolean DEFAULT true NOT NULL,
    media_quality character varying(20) DEFAULT 'low'::character varying NOT NULL
);


--
-- Name: harvests; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.harvests (
    id character varying(100) NOT NULL,
    pond_id character varying(10) NOT NULL,
    harvest_type character varying(20) NOT NULL,
    method_type character varying(50) NOT NULL,
    amount_kg real NOT NULL,
    mortality_kg real DEFAULT 0 NOT NULL,
    notes text,
    harvested_by character varying(50) NOT NULL,
    harvested_at timestamp without time zone DEFAULT now() NOT NULL,
    start_date character varying(10),
    end_date character varying(10),
    date_range_type character varying(30) DEFAULT 'SINCE_LAST_HARVEST'::character varying,
    total_feed_kg real DEFAULT 0,
    total_mortality_kg real DEFAULT 0,
    biomass_kg real DEFAULT 0,
    shrimp_type_key character varying(50),
    dissolved_oxygen real,
    temperature real,
    ph real,
    media_urls jsonb DEFAULT '[]'::jsonb,
    public_id character varying(100)
);


--
-- Name: pcr_diseases; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.pcr_diseases (
    disease_code character varying(50) NOT NULL,
    display_name_en character varying(100) NOT NULL,
    display_name_vi character varying(100) NOT NULL,
    active boolean DEFAULT true NOT NULL
);


--
-- Name: pcr_results; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.pcr_results (
    id character varying(100) NOT NULL,
    daily_report_id character varying(100) NOT NULL,
    pond_id character varying(10) NOT NULL,
    sample_date character varying(10) NOT NULL,
    disease_code character varying(50) NOT NULL,
    result character varying(20) NOT NULL,
    lab_name character varying(100),
    notes text,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: pond_transfers; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.pond_transfers (
    id character varying(100) NOT NULL,
    source_pond_id character varying(10) NOT NULL,
    destination_pond_id character varying(10) NOT NULL,
    biomass_kg real NOT NULL,
    mortality_kg real DEFAULT 0 NOT NULL,
    notes text,
    transferred_by character varying(50) NOT NULL,
    transferred_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: ponds; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.ponds (
    pond_id character varying(10) NOT NULL,
    group_zone character varying(5) NOT NULL,
    current_shrimp_type_key character varying(50) NOT NULL,
    shrimp_type character varying(50) NOT NULL,
    status character varying(20) DEFAULT 'GOOD'::character varying NOT NULL,
    size_m2 integer NOT NULL,
    depth_m real NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    assigned_to character varying(50)
);


--
-- Name: sensor_readings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.sensor_readings (
    id character varying(100) NOT NULL,
    pond_id character varying(10) NOT NULL,
    temperature real NOT NULL,
    dissolved_oxygen real NOT NULL,
    ph real NOT NULL,
    "timestamp" timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: sessions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.sessions (
    id character varying(100) NOT NULL,
    user_id character varying(36) NOT NULL,
    username character varying(50) NOT NULL,
    expires_at timestamp without time zone NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


--
-- Name: shrimp_statuses; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.shrimp_statuses (
    code character varying(30) NOT NULL,
    display_name_en character varying(100) NOT NULL,
    display_name_vi character varying(100) NOT NULL,
    active boolean DEFAULT true NOT NULL
);


--
-- Name: shrimp_types; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.shrimp_types (
    key character varying(50) NOT NULL,
    name_en character varying(100) NOT NULL,
    name_vi character varying(100) NOT NULL,
    description text NOT NULL
);


--
-- Name: supplement_types; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.supplement_types (
    key character varying(50) NOT NULL,
    name_en character varying(100) NOT NULL,
    name_vi character varying(100) NOT NULL,
    category character varying(50) NOT NULL,
    description text NOT NULL
);


--
-- Name: treatment_types; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.treatment_types (
    key character varying(50) NOT NULL,
    name_en character varying(100) NOT NULL,
    name_vi character varying(100) NOT NULL,
    category character varying(50) NOT NULL,
    description text NOT NULL
);


--
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users (
    id character varying(36) DEFAULT gen_random_uuid() NOT NULL,
    username character varying(50) NOT NULL,
    password character varying(255) NOT NULL,
    role character varying(20) DEFAULT 'EMPLOYEE'::character varying NOT NULL,
    display_name character varying(100) NOT NULL,
    assigned_ponds text[],
    mfa_enabled boolean DEFAULT false NOT NULL
);


--
-- Name: alert_rules alert_rules_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.alert_rules
    ADD CONSTRAINT alert_rules_pkey PRIMARY KEY (id);


--
-- Name: alerts alerts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.alerts
    ADD CONSTRAINT alerts_pkey PRIMARY KEY (id);


--
-- Name: audit_logs audit_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_pkey PRIMARY KEY (id);


--
-- Name: daily_report_feed_types daily_report_feed_types_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.daily_report_feed_types
    ADD CONSTRAINT daily_report_feed_types_pkey PRIMARY KEY (id);


--
-- Name: daily_reports daily_reports_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.daily_reports
    ADD CONSTRAINT daily_reports_pkey PRIMARY KEY (id);


--
-- Name: diagnoses diagnoses_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.diagnoses
    ADD CONSTRAINT diagnoses_pkey PRIMARY KEY (id);


--
-- Name: diagnosis_types diagnosis_types_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.diagnosis_types
    ADD CONSTRAINT diagnosis_types_pkey PRIMARY KEY (key);


--
-- Name: feed_additives feed_additives_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.feed_additives
    ADD CONSTRAINT feed_additives_pkey PRIMARY KEY (key);


--
-- Name: feed_types feed_types_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.feed_types
    ADD CONSTRAINT feed_types_pkey PRIMARY KEY (key);


--
-- Name: harvest_summary_settings harvest_summary_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.harvest_summary_settings
    ADD CONSTRAINT harvest_summary_settings_pkey PRIMARY KEY (id);


--
-- Name: harvests harvests_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.harvests
    ADD CONSTRAINT harvests_pkey PRIMARY KEY (id);


--
-- Name: pcr_diseases pcr_diseases_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pcr_diseases
    ADD CONSTRAINT pcr_diseases_pkey PRIMARY KEY (disease_code);


--
-- Name: pcr_results pcr_results_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pcr_results
    ADD CONSTRAINT pcr_results_pkey PRIMARY KEY (id);


--
-- Name: pond_transfers pond_transfers_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pond_transfers
    ADD CONSTRAINT pond_transfers_pkey PRIMARY KEY (id);


--
-- Name: ponds ponds_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ponds
    ADD CONSTRAINT ponds_pkey PRIMARY KEY (pond_id);


--
-- Name: sensor_readings sensor_readings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sensor_readings
    ADD CONSTRAINT sensor_readings_pkey PRIMARY KEY (id);


--
-- Name: sessions sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sessions
    ADD CONSTRAINT sessions_pkey PRIMARY KEY (id);


--
-- Name: shrimp_statuses shrimp_statuses_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.shrimp_statuses
    ADD CONSTRAINT shrimp_statuses_pkey PRIMARY KEY (code);


--
-- Name: shrimp_types shrimp_types_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.shrimp_types
    ADD CONSTRAINT shrimp_types_pkey PRIMARY KEY (key);


--
-- Name: supplement_types supplement_types_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.supplement_types
    ADD CONSTRAINT supplement_types_pkey PRIMARY KEY (key);


--
-- Name: treatment_types treatment_types_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.treatment_types
    ADD CONSTRAINT treatment_types_pkey PRIMARY KEY (key);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: users users_username_unique; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_username_unique UNIQUE (username);


--
-- PostgreSQL database dump complete
--


