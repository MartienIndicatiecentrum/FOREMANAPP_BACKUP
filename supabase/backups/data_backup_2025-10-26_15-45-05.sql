SET session_replication_role = replica;

--
-- PostgreSQL database dump
--

-- \restrict GQEYn4HUFosdaamr0bMfd6dTPi1BcMSeG3fGCbplXPa0qJxgjsfJ7XMFlXNrux6

-- Dumped from database version 17.6
-- Dumped by pg_dump version 17.6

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

--
-- Data for Name: audit_log_entries; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: flow_state; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: users; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--

INSERT INTO "auth"."users" ("instance_id", "id", "aud", "role", "email", "encrypted_password", "email_confirmed_at", "invited_at", "confirmation_token", "confirmation_sent_at", "recovery_token", "recovery_sent_at", "email_change_token_new", "email_change", "email_change_sent_at", "last_sign_in_at", "raw_app_meta_data", "raw_user_meta_data", "is_super_admin", "created_at", "updated_at", "phone", "phone_confirmed_at", "phone_change", "phone_change_token", "phone_change_sent_at", "email_change_token_current", "email_change_confirm_status", "banned_until", "reauthentication_token", "reauthentication_sent_at", "is_sso_user", "deleted_at", "is_anonymous") VALUES
	(NULL, 'b75997db-313d-45a3-87c5-ded74307c1e5', NULL, NULL, 'martienstrik@hotmail.com', NULL, '2025-10-25 10:00:45.450615+00', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '{"provider": "email", "providers": ["email"]}', '{"name": "Martien Strik"}', NULL, '2025-10-25 10:00:45.450615+00', '2025-10-25 10:00:45.450615+00', NULL, NULL, '', '', NULL, '', 0, NULL, '', NULL, false, NULL, false);


--
-- Data for Name: identities; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: instances; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: oauth_clients; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: sessions; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: mfa_amr_claims; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: mfa_factors; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: mfa_challenges; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: oauth_authorizations; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: oauth_consents; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: one_time_tokens; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: refresh_tokens; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: sso_providers; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: saml_providers; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: saml_relay_states; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: sso_domains; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: clients; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO "public"."clients" ("id", "name", "email", "address", "kvk", "billing_email", "contact_phone", "is_active", "created_at", "updated_at", "postal_code", "city", "btw_number") VALUES
	('11111111-1111-1111-1111-111111111111', 'Gemeente Amsterdam', 'info@amsterdam.nl', 'Amstel 1, 1011 PN Amsterdam', '34366966', 'facturen@amsterdam.nl', '020-5551000', true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00', NULL, NULL, NULL),
	('22222222-2222-2222-2222-222222222222', 'Woningbouwvereniging De Alliantie', 'contact@de-alliantie.nl', 'Postbus 32, 1000 AA Amsterdam', '33292514', 'administratie@de-alliantie.nl', '020-5552000', true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00', NULL, NULL, NULL),
	('33333333-3333-3333-3333-333333333333', 'BAM Utiliteitsbouw', 'info@bam.nl', 'Runnenburg 9, 3981 AZ Bunnik', '56420358', 'projecten@bam.nl', '030-6593939', true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00', NULL, NULL, NULL),
	('44444444-4444-4444-4444-444444444444', 'Schiphol Group', 'aanbesteding@schiphol.nl', 'Evert van de Beekstraat 202, 1118 CP Schiphol', '14015849', 'inkoop@schiphol.nl', '020-6014050', true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00', NULL, NULL, NULL),
	('55555555-5555-5555-5555-555555555555', 'ProRail', 'projecten@prorail.nl', 'Moreelsepark 3, 3511 EP Utrecht', '30124356', 'financien@prorail.nl', '030-2357000', true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00', NULL, NULL, NULL);


--
-- Data for Name: projects; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO "public"."projects" ("id", "client_id", "name", "description", "is_active", "created_at", "updated_at") VALUES
	('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'Renovatie Hoofdkantoor', 'Renovatie van het gemeentehuis aan de Amstel', true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00'),
	('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '11111111-1111-1111-1111-111111111111', 'Nieuwe Bibliotheek Zuid', 'Nieuwbouw bibliotheek in Amsterdam Zuid', true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00'),
	('cccccccc-cccc-cccc-cccc-cccccccccccc', '22222222-2222-2222-2222-222222222222', 'Woningbouw IJburg', 'Nieuwbouw 120 sociale huurwoningen', true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00'),
	('dddddddd-dddd-dddd-dddd-dddddddddddd', '22222222-2222-2222-2222-222222222222', 'Renovatie Complex Noord', 'Groot onderhoud 80 woningen Amsterdam Noord', true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00'),
	('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', '33333333-3333-3333-3333-333333333333', 'Kantoorpand Utrecht CS', 'Nieuwbouw kantoorgebouw naast Utrecht CS', true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00'),
	('ffffffff-ffff-ffff-ffff-ffffffffffff', '44444444-4444-4444-4444-444444444444', 'Terminal Uitbreiding', 'Uitbreiding gate area Schiphol Plaza', true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00'),
	('10101010-1010-1010-1010-101010101010', '55555555-5555-5555-5555-555555555555', 'Spoorvernieuwing A10', 'Vernieuwing spoorinfrastructuur A10 corridor', true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00');


--
-- Data for Name: locations; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO "public"."locations" ("id", "project_id", "name", "address", "is_active", "created_at", "updated_at") VALUES
	('a1a1a1a1-a1a1-a1a1-a1a1-a1a1a1a1a1a1', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Hoofdgebouw', 'Amstel 1, 1011 PN Amsterdam', true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00'),
	('a2a2a2a2-a2a2-a2a2-a2a2-a2a2a2a2a2a2', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Bijgebouw Oost', 'Amstel 3, 1011 PN Amsterdam', true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00'),
	('b1b1b1b1-b1b1-b1b1-b1b1-b1b1b1b1b1b1', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Bouwterrein Bibliotheek', 'De Boelelaan 1105, 1081 HV Amsterdam', true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00'),
	('c1c1c1c1-c1c1-c1c1-c1c1-c1c1c1c1c1c1', 'cccccccc-cccc-cccc-cccc-cccccccccccc', 'Bouwlocatie Blok A', 'IJburglaan 1, 1087 AA Amsterdam', true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00'),
	('c2c2c2c2-c2c2-c2c2-c2c2-c2c2c2c2c2c2', 'cccccccc-cccc-cccc-cccc-cccccccccccc', 'Bouwlocatie Blok B', 'IJburglaan 50, 1087 AA Amsterdam', true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00'),
	('d1d1d1d1-d1d1-d1d1-d1d1-d1d1d1d1d1d1', 'dddddddd-dddd-dddd-dddd-dddddddddddd', 'Complex Noord-West', 'Buikslotermeerplein 1, 1025 ET Amsterdam', true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00'),
	('e1e1e1e1-e1e1-e1e1-e1e1-e1e1e1e1e1e1', 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'Bouwplaats Stationsgebied', 'Croeselaan 1, 3521 BJ Utrecht', true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00'),
	('f1f1f1f1-f1f1-f1f1-f1f1-f1f1f1f1f1f1', 'ffffffff-ffff-ffff-ffff-ffffffffffff', 'Gate Area Noord', 'Vertrekpassage, 1118 AX Schiphol', true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00'),
	('01010101-0101-0101-0101-010101010101', '10101010-1010-1010-1010-101010101010', 'Traject A10 Zuid', 'A10 km 12-15, Amsterdam', true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00');


--
-- Data for Name: staff; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO "public"."staff" ("id", "user_id", "name", "email", "hourly_rate", "zzp", "is_active", "created_at", "updated_at") VALUES
	('a0000001-0001-0001-0001-000000000001', NULL, 'Jan Jansen', 'jan.jansen@voormanapp.nl', 45.00, false, true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00'),
	('a0000002-0002-0002-0002-000000000002', NULL, 'Piet Pietersen', 'piet.pietersen@voormanapp.nl', 48.00, false, true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00'),
	('a0000003-0003-0003-0003-000000000003', NULL, 'Klaas de Vries', 'klaas.devries@voormanapp.nl', 42.00, false, true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00'),
	('a0000004-0004-0004-0004-000000000004', NULL, 'Mohamed El Amrani', 'mohamed.elamrani@voormanapp.nl', 50.00, false, true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00'),
	('a0000005-0005-0005-0005-000000000005', NULL, 'Lisa van der Berg', 'lisa.vandeberg@voormanapp.nl', 46.00, false, true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00'),
	('a0000006-0006-0006-0006-000000000006', NULL, 'Ahmed Hassan', 'ahmed.hassan@zzp.nl', 55.00, true, true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00'),
	('a0000007-0007-0007-0007-000000000007', NULL, 'Sophie Bakker', 'sophie.bakker@zzp.nl', 52.00, true, true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00'),
	('a0000008-0008-0008-0008-000000000008', NULL, 'Marco Visser', 'marco.visser@voormanapp.nl', 44.00, false, true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00'),
	('a0000009-0009-0009-0009-000000000009', NULL, 'Anna de Jong', 'anna.dejong@voormanapp.nl', 47.00, false, true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00'),
	('a0000010-0010-0010-0010-000000000010', NULL, 'Tom Hendriks', 'tom.hendriks@voormanapp.nl', 41.00, false, true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00');


--
-- Data for Name: timesheets; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO "public"."timesheets" ("id", "week_number", "year", "date", "location_id", "project_id", "foreman_id", "status", "notes", "submitted_at", "approved_at", "approved_by", "created_at", "updated_at") VALUES
	('1ee49046-f9ce-4491-a609-eb645a326a42', 43, 2025, '2025-10-22', 'e1e1e1e1-e1e1-e1e1-e1e1-e1e1e1e1e1e1', NULL, 'a0000001-0001-0001-0001-000000000001', 'APPROVED', '', '2025-10-22 14:53:34.944+00', '2025-10-22 14:53:36.861+00', NULL, '2025-10-22 14:53:34.957695+00', '2025-10-22 14:53:34.957695+00'),
	('2c3dd656-22f5-45f3-ac27-67582192f5c7', 42, 2025, '2025-10-19', 'e1e1e1e1-e1e1-e1e1-e1e1-e1e1e1e1e1e1', NULL, 'a0000001-0001-0001-0001-000000000001', 'APPROVED', '', '2025-10-22 15:00:26.16+00', '2025-10-22 15:00:28.023+00', NULL, '2025-10-22 15:00:26.167598+00', '2025-10-22 15:00:26.167598+00');


--
-- Data for Name: weekly_statements; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO "public"."weekly_statements" ("id", "week_number", "year", "project_id", "location_id", "total_hours", "total_cost", "status", "notes", "week_start", "week_end", "total_staff_costs", "total_machine_costs", "total_costs", "btw_percentage", "btw_amount", "total_including_btw", "approved_at", "created_at", "updated_at") VALUES
	('3ab8a807-259f-4e3f-a9a3-0035be4d22e5', 43, 2025, 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'e1e1e1e1-e1e1-e1e1-e1e1-e1e1e1e1e1e1', 8.00, 360.00, 'APPROVED', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2025-10-22 14:53:36.923506+00', '2025-10-22 14:53:36.923506+00'),
	('661fe12c-5ba1-41f8-af26-4c58cc8dd947', 42, 2025, 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'e1e1e1e1-e1e1-e1e1-e1e1-e1e1e1e1e1e1', 8.00, 360.00, 'APPROVED', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2025-10-22 15:00:28.058616+00', '2025-10-22 15:00:28.058616+00');


--
-- Data for Name: work_orders; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO "public"."work_orders" ("id", "work_order_number", "client_id", "project_id", "weekly_statement_id", "status", "total_amount", "description", "sent_at", "approved_at", "rejected_at", "invoice_sent_at", "invoice_sent_to_email", "invoice_number", "timesheet_id", "total_costs", "total_hours", "btw_percentage", "btw_amount", "total_including_btw", "expiry_date", "verification_code", "created_at", "updated_at") VALUES
	('0a9f7024-2ea4-4225-a85c-f522158cba08', 'WO-2025-0001', '33333333-3333-3333-3333-333333333333', 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', '3ab8a807-259f-4e3f-a9a3-0035be4d22e5', 'SENT', 360.00, NULL, '2025-10-22 14:53:45.869+00', NULL, NULL, NULL, NULL, NULL, NULL, 0.00, 0.00, 21.00, 0.00, 0.00, '2025-10-29', NULL, '2025-10-22 14:53:36.961152+00', '2025-10-22 14:53:36.961152+00'),
	('660dde2a-9e58-4d18-9663-86f21fa448cf', 'WO-2025-0004', '33333333-3333-3333-3333-333333333333', NULL, NULL, 'SENT', NULL, NULL, '2025-10-22 14:59:13.059+00', NULL, NULL, NULL, NULL, NULL, '1ee49046-f9ce-4491-a609-eb645a326a42', 800.00, 16.00, 21.00, 168.00, 968.00, '2025-12-31', NULL, '2025-10-22 14:56:22.192552+00', '2025-10-22 14:56:22.192552+00'),
	('4ca053c3-d702-4881-9a3c-2bfc1b9627aa', 'WO-2025-0002', '33333333-3333-3333-3333-333333333333', 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', '661fe12c-5ba1-41f8-af26-4c58cc8dd947', 'SENT', 360.00, NULL, '2025-10-22 15:01:14.588+00', NULL, NULL, NULL, NULL, NULL, NULL, 0.00, 0.00, 21.00, 0.00, 0.00, '2025-10-29', NULL, '2025-10-22 15:00:28.086193+00', '2025-10-22 15:00:28.086193+00'),
	('5d9403e5-c0b9-4592-b10f-8eae51703db4', 'WO-2025-0005', '33333333-3333-3333-3333-333333333333', NULL, NULL, 'APPROVED', NULL, NULL, '2025-10-22 15:11:10.138+00', '2025-10-22 15:11:10.139+00', NULL, NULL, NULL, NULL, NULL, 1200.00, 24.00, 21.00, 252.00, 1452.00, '2025-12-31', NULL, '2025-10-22 15:11:10.167553+00', '2025-10-22 15:11:10.167553+00');


--
-- Data for Name: client_approvals; Type: TABLE DATA; Schema: kantoor; Owner: postgres
--



--
-- Data for Name: functions; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO "public"."functions" ("id", "code", "name", "description", "is_active", "created_at", "updated_at") VALUES
	('f0000001-0001-0001-0001-000000000001', 'TIMMERMAN', 'Timmerman', 'Timmerwerkzaamheden', true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00'),
	('f0000002-0002-0002-0002-000000000002', 'METSELAAR', 'Metselaar', 'Metselwerkzaamheden', true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00'),
	('f0000003-0003-0003-0003-000000000003', 'LOODGIETER', 'Loodgieter', 'Installatie en reparatie leidingen', true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00'),
	('f0000004-0004-0004-0004-000000000004', 'ELECTRICIEN', 'Elektricien', 'Elektrische installaties', true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00'),
	('f0000005-0005-0005-0005-000000000005', 'SCHILDER', 'Schilder', 'Schilder- en afwerkwerkzaamheden', true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00'),
	('f0000006-0006-0006-0006-000000000006', 'STUKADOOR', 'Stukadoor', 'Pleister- en stucwerkzaamheden', true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00'),
	('f0000007-0007-0007-0007-000000000007', 'VOEGER', 'Voeger', 'Voegwerkzaamheden', true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00'),
	('f0000008-0008-0008-0008-000000000008', 'GRONDWERKER', 'Grondwerker', 'Grondwerk en funderingen', true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00'),
	('f0000009-0009-0009-0009-000000000009', 'KRAANMACHINIST', 'Kraanmachinist', 'Bediening hijskranen', true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00'),
	('f0000010-0010-0010-0010-000000000010', 'HULP', 'Bouwvakker/Hulp', 'Algemene bouwwerkzaamheden', true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00');


--
-- Data for Name: machines; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO "public"."machines" ("id", "name", "unit", "description", "is_active", "created_at", "updated_at") VALUES
	('b0000001-0001-0001-0001-000000000001', 'Torenkraan 40m', 'HOUR', 'Torenkraan met 40 meter bereik', true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00'),
	('b0000002-0002-0002-0002-000000000002', 'Mobiele Kraan 25 ton', 'HOUR', 'Mobiele kraan 25 ton hijscapaciteit', true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00'),
	('b0000003-0003-0003-0003-000000000003', 'Hoogwerker 18m', 'DAY', 'Schaarhoogwerker tot 18 meter', true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00'),
	('b0000004-0004-0004-0004-000000000004', 'Minigraver 3 ton', 'DAY', 'Minigraver 3 ton graafgewicht', true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00'),
	('b0000005-0005-0005-0005-000000000005', 'Dumper 1.5 ton', 'DAY', 'Rupsendumper 1.5 ton laadvermogen', true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00'),
	('b0000006-0006-0006-0006-000000000006', 'Betonmixer 300L', 'DAY', 'Betonmixer 300 liter', true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00'),
	('b0000007-0007-0007-0007-000000000007', 'Hei-installatie', 'HOUR', 'Heistelling voor palen', true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00'),
	('b0000008-0008-0008-0008-000000000008', 'Steiger Pakket', 'DAY', 'Complete steigerconstructie per dag', true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00');


--
-- Data for Name: timesheet_entries; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO "public"."timesheet_entries" ("id", "timesheet_id", "staff_id", "function_id", "hours_decimal", "regular_hours", "overtime_hours", "notes", "created_at", "updated_at", "custom_hourly_rate") VALUES
	('c584f45e-0317-4000-a3ec-af51a922a353', '1ee49046-f9ce-4491-a609-eb645a326a42', 'a0000001-0001-0001-0001-000000000001', 'f0000001-0001-0001-0001-000000000001', 8.00, 8.00, 0.00, '', '2025-10-22 14:53:35.059682+00', '2025-10-22 14:53:35.059682+00', NULL),
	('a08658bc-ed81-4ce5-8472-dae0dce0404b', '2c3dd656-22f5-45f3-ac27-67582192f5c7', 'a0000001-0001-0001-0001-000000000001', 'f0000002-0002-0002-0002-000000000002', 8.00, 8.00, 0.00, '', '2025-10-22 15:00:26.207821+00', '2025-10-22 15:00:26.207821+00', NULL);


--
-- Data for Name: overtime_hours; Type: TABLE DATA; Schema: public; Owner: postgres
--



--
-- Data for Name: rate_cards; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO "public"."rate_cards" ("id", "function_id", "machine_id", "rate", "scope", "client_id", "project_id", "valid_from", "valid_until", "is_active", "created_at", "updated_at") VALUES
	('c0000001-0001-0001-0001-000000000001', 'f0000001-0001-0001-0001-000000000001', NULL, 65.00, 'GLOBAL', NULL, NULL, '2025-01-01', NULL, true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00'),
	('c0000002-0002-0002-0002-000000000002', 'f0000002-0002-0002-0002-000000000002', NULL, 68.00, 'GLOBAL', NULL, NULL, '2025-01-01', NULL, true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00'),
	('c0000003-0003-0003-0003-000000000003', 'f0000003-0003-0003-0003-000000000003', NULL, 70.00, 'GLOBAL', NULL, NULL, '2025-01-01', NULL, true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00'),
	('c0000004-0004-0004-0004-000000000004', 'f0000004-0004-0004-0004-000000000004', NULL, 72.00, 'GLOBAL', NULL, NULL, '2025-01-01', NULL, true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00'),
	('c0000005-0005-0005-0005-000000000005', 'f0000005-0005-0005-0005-000000000005', NULL, 62.00, 'GLOBAL', NULL, NULL, '2025-01-01', NULL, true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00'),
	('c0000006-0006-0006-0006-000000000006', 'f0000006-0006-0006-0006-000000000006', NULL, 64.00, 'GLOBAL', NULL, NULL, '2025-01-01', NULL, true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00'),
	('c0000007-0007-0007-0007-000000000007', 'f0000007-0007-0007-0007-000000000007', NULL, 60.00, 'GLOBAL', NULL, NULL, '2025-01-01', NULL, true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00'),
	('c0000008-0008-0008-0008-000000000008', 'f0000008-0008-0008-0008-000000000008', NULL, 58.00, 'GLOBAL', NULL, NULL, '2025-01-01', NULL, true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00'),
	('c0000009-0009-0009-0009-000000000009', 'f0000009-0009-0009-0009-000000000009', NULL, 75.00, 'GLOBAL', NULL, NULL, '2025-01-01', NULL, true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00'),
	('c0000010-0010-0010-0010-000000000010', 'f0000010-0010-0010-0010-000000000010', NULL, 52.00, 'GLOBAL', NULL, NULL, '2025-01-01', NULL, true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00'),
	('c0000011-0011-0011-0011-000000000011', NULL, 'b0000001-0001-0001-0001-000000000001', 125.00, 'GLOBAL', NULL, NULL, '2025-01-01', NULL, true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00'),
	('c0000012-0012-0012-0012-000000000012', NULL, 'b0000002-0002-0002-0002-000000000002', 95.00, 'GLOBAL', NULL, NULL, '2025-01-01', NULL, true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00'),
	('c0000013-0013-0013-0013-000000000013', NULL, 'b0000003-0003-0003-0003-000000000003', 150.00, 'GLOBAL', NULL, NULL, '2025-01-01', NULL, true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00'),
	('c0000014-0014-0014-0014-000000000014', NULL, 'b0000004-0004-0004-0004-000000000004', 180.00, 'GLOBAL', NULL, NULL, '2025-01-01', NULL, true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00'),
	('c0000015-0015-0015-0015-000000000015', NULL, 'b0000005-0005-0005-0005-000000000005', 120.00, 'GLOBAL', NULL, NULL, '2025-01-01', NULL, true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00'),
	('c0000016-0016-0016-0016-000000000016', NULL, 'b0000006-0006-0006-0006-000000000006', 85.00, 'GLOBAL', NULL, NULL, '2025-01-01', NULL, true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00'),
	('c0000017-0017-0017-0017-000000000017', NULL, 'b0000007-0007-0007-0007-000000000007', 200.00, 'GLOBAL', NULL, NULL, '2025-01-01', NULL, true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00'),
	('c0000018-0018-0018-0018-000000000018', NULL, 'b0000008-0008-0008-0008-000000000008', 75.00, 'GLOBAL', NULL, NULL, '2025-01-01', NULL, true, '2025-10-25 07:01:39.512306+00', '2025-10-25 07:01:39.512306+00');


--
-- Data for Name: rates; Type: TABLE DATA; Schema: public; Owner: postgres
--



--
-- Data for Name: user_roles; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO "public"."user_roles" ("id", "user_id", "role", "created_at") VALUES
	('e5d62644-5fac-4860-a58c-a9a49faebdb4', 'b75997db-313d-45a3-87c5-ded74307c1e5', 'ADMIN', '2025-10-25 10:00:45.450615+00');


--
-- Data for Name: buckets; Type: TABLE DATA; Schema: storage; Owner: supabase_storage_admin
--

INSERT INTO "storage"."buckets" ("id", "name", "owner", "created_at", "updated_at", "public", "avif_autodetection", "file_size_limit", "allowed_mime_types", "owner_id", "type") VALUES
	('work-order-signatures', 'work-order-signatures', NULL, '2025-10-17 07:31:56.827092+00', '2025-10-17 07:31:56.827092+00', true, false, 2097152, '{image/png,image/jpeg,image/jpg}', NULL, 'STANDARD');


--
-- Data for Name: buckets_analytics; Type: TABLE DATA; Schema: storage; Owner: supabase_storage_admin
--



--
-- Data for Name: objects; Type: TABLE DATA; Schema: storage; Owner: supabase_storage_admin
--

INSERT INTO "storage"."objects" ("id", "bucket_id", "name", "owner", "created_at", "updated_at", "last_accessed_at", "metadata", "version", "owner_id", "user_metadata", "level") VALUES
	('042ae62f-12fe-4e06-995e-bec0dafdcdd1', 'work-order-signatures', 'signature_efe16d7b-ac03-4fc4-8090-b4a0b72c1345_1760700701025.png', '16b2da2b-1f97-420a-9420-9c17763068da', '2025-10-17 11:31:40.208311+00', '2025-10-17 11:31:40.208311+00', '2025-10-17 11:31:40.208311+00', '{"eTag": "\"574bdd4c9849ae9c3d66b810d526f9df\"", "size": 5109, "mimetype": "image/png", "cacheControl": "max-age=3600", "lastModified": "2025-10-17T11:31:41.000Z", "contentLength": 5109, "httpStatusCode": 200}', 'fce5900c-dba3-4b1b-b506-c3bf6ea8ce41', '16b2da2b-1f97-420a-9420-9c17763068da', '{}', 1),
	('a0b004c9-35fe-4259-bf25-f84576044a78', 'work-order-signatures', 'signature_5162c033-04ce-4a73-a4ec-3f06cef494f5_1760700717929.png', '16b2da2b-1f97-420a-9420-9c17763068da', '2025-10-17 11:31:57.01193+00', '2025-10-17 11:31:57.01193+00', '2025-10-17 11:31:57.01193+00', '{"eTag": "\"bb5f814eea5fbf7356d3fff00528268c\"", "size": 4788, "mimetype": "image/png", "cacheControl": "max-age=3600", "lastModified": "2025-10-17T11:31:57.000Z", "contentLength": 4788, "httpStatusCode": 200}', '80e0a1b4-7c7b-4bd9-9877-baedf0190511', '16b2da2b-1f97-420a-9420-9c17763068da', '{}', 1),
	('5af0939e-26b1-4cb1-9a32-d9216e566bd3', 'work-order-signatures', 'signature_f493b5de-c977-45a5-aaa5-5a02221e0c5b_1760778692868.png', '16b2da2b-1f97-420a-9420-9c17763068da', '2025-10-18 09:11:32.034756+00', '2025-10-18 09:11:32.034756+00', '2025-10-18 09:11:32.034756+00', '{"eTag": "\"1262cf2bb6febd67d3ca08021dbb8712\"", "size": 4485, "mimetype": "image/png", "cacheControl": "max-age=3600", "lastModified": "2025-10-18T09:11:32.000Z", "contentLength": 4485, "httpStatusCode": 200}', '86a11fbc-15e6-4efd-bf35-7620f7434ccc', '16b2da2b-1f97-420a-9420-9c17763068da', '{}', 1),
	('c293a1d4-b92d-4e24-856d-9714f66c6806', 'work-order-signatures', 'signature_e6a5eb27-6fde-4885-9cdd-12c2ea8edabc_1760788313919.png', '16b2da2b-1f97-420a-9420-9c17763068da', '2025-10-18 11:51:53.889013+00', '2025-10-18 11:51:53.889013+00', '2025-10-18 11:51:53.889013+00', '{"eTag": "\"38ab1f4c76c3e21f6c36bb9a89f0f204\"", "size": 4647, "mimetype": "image/png", "cacheControl": "max-age=3600", "lastModified": "2025-10-18T11:51:54.000Z", "contentLength": 4647, "httpStatusCode": 200}', 'c597a81c-c98c-4f6c-81ba-fb5dbe9f92c5', '16b2da2b-1f97-420a-9420-9c17763068da', '{}', 1),
	('77d8d8d8-00f3-4fb9-b5a6-63b5186003a5', 'work-order-signatures', 'signature_f876993d-4de3-4920-bca1-19210e6c33e4_1760879017061.png', '16b2da2b-1f97-420a-9420-9c17763068da', '2025-10-19 13:03:36.92378+00', '2025-10-19 13:03:36.92378+00', '2025-10-19 13:03:36.92378+00', '{"eTag": "\"e1ffae0ec6f2dfe08666a67bac528b63\"", "size": 4618, "mimetype": "image/png", "cacheControl": "max-age=3600", "lastModified": "2025-10-19T13:03:37.000Z", "contentLength": 4618, "httpStatusCode": 200}', 'ded11c17-27d2-46be-89c4-5755543644a5', '16b2da2b-1f97-420a-9420-9c17763068da', '{}', 1),
	('20ec6498-485f-412d-a651-8afbba7e1fc7', 'work-order-signatures', 'signature_e6a5eb27-6fde-4885-9cdd-12c2ea8edabc_1760889928648.png', '16b2da2b-1f97-420a-9420-9c17763068da', '2025-10-19 16:05:28.376506+00', '2025-10-19 16:05:28.376506+00', '2025-10-19 16:05:28.376506+00', '{"eTag": "\"7aa5846002edde085899e98f5b94fbf5\"", "size": 4494, "mimetype": "image/png", "cacheControl": "max-age=3600", "lastModified": "2025-10-19T16:05:29.000Z", "contentLength": 4494, "httpStatusCode": 200}', '445b537c-4dc7-4633-a58f-b45ace974a12', '16b2da2b-1f97-420a-9420-9c17763068da', '{}', 1);


--
-- Data for Name: prefixes; Type: TABLE DATA; Schema: storage; Owner: supabase_storage_admin
--



--
-- Data for Name: s3_multipart_uploads; Type: TABLE DATA; Schema: storage; Owner: supabase_storage_admin
--



--
-- Data for Name: s3_multipart_uploads_parts; Type: TABLE DATA; Schema: storage; Owner: supabase_storage_admin
--



--
-- Name: refresh_tokens_id_seq; Type: SEQUENCE SET; Schema: auth; Owner: supabase_auth_admin
--

SELECT pg_catalog.setval('"auth"."refresh_tokens_id_seq"', 200, true);


--
-- Name: work_order_sequence; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('"public"."work_order_sequence"', 1, false);


--
-- PostgreSQL database dump complete
--

-- \unrestrict GQEYn4HUFosdaamr0bMfd6dTPi1BcMSeG3fGCbplXPa0qJxgjsfJ7XMFlXNrux6

RESET ALL;
