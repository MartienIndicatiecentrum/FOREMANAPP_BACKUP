SET session_replication_role = replica;

--
-- PostgreSQL database dump
--

-- \restrict 0deYb26jXhQ8odK8MR88aM6WcOJPg7lHaTZdRtw6BrjhM8sPdqfTBDD9DidGjO3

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
-- Data for Name: Voorman; Type: TABLE DATA; Schema: public; Owner: postgres
--



--
-- Data for Name: client_portal_users; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO "public"."client_portal_users" ("id", "auth_user_id", "email", "full_name", "phone", "job_title", "active", "email_verified", "last_login_at", "created_at", "updated_at") VALUES
	('0462db38-ea6a-41ea-95dd-2662b3d85c15', '58384cd8-f3b9-42f5-99e2-3369dcc8fb48', 'martienstrik@hotmail.com', 'Martien Strik', NULL, NULL, true, false, NULL, '2025-10-17 09:45:29.111543+00', '2025-10-17 09:45:29.111543+00'),
	('23718daa-8b88-4f8b-8b73-663193c3d2b3', '16b2da2b-1f97-420a-9420-9c17763068da', 'klantportaal@test.nl', 'Test Gebruiker', '+31612345678', 'Test Beheerder', true, true, '2025-10-18 11:18:07.713+00', '2025-10-16 12:55:34.305613+00', '2025-10-16 12:55:34.305613+00');


--
-- Data for Name: clients; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO "public"."clients" ("id", "name", "kvk", "billing_email", "contact_phone", "address", "active", "created_at", "updated_at", "company_name", "kvk_number", "btw_number", "website", "street", "house_number", "postal_code", "city", "country", "payment_terms_days", "default_btw_percentage", "notes", "contact_person") VALUES
	('d55e38cc-c789-41a7-8ba2-d215ee8a2f1a', 'Demo Klant BV', '12345678', 'factuur@demoklant.nl', NULL, NULL, true, '2025-10-10 08:11:35.752078+00', '2025-10-10 08:11:35.752078+00', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'Nederland', 30, 21.00, NULL, NULL),
	('11111111-1111-1111-1111-111111111111', 'Demo Klant BV', NULL, 'factuur@demoklant.nl', '+31612345678', 'Damstraat 1, 1012 Amsterdam', true, '2025-10-14 09:19:27.600662+00', '2025-10-14 09:19:27.600662+00', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'Nederland', 30, 21.00, NULL, NULL),
	('c7419494-d8df-42a0-aa09-0bc5b68eef35', 'Test Klant BV', NULL, 'test.client@voormanapp.test', '06-12345678', NULL, true, '2025-10-17 16:55:45.112742+00', '2025-10-17 16:55:45.112742+00', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'Nederland', 30, 21.00, NULL, NULL),
	('63c3df37-764d-44fc-9f02-5428d8e50c8e', 'Test Klant BV', NULL, 'test.client@voormanapp.test', '06-12345678', NULL, true, '2025-10-17 17:00:24.442526+00', '2025-10-17 17:00:24.442526+00', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'Nederland', 30, 21.00, NULL, NULL),
	('7985bfae-0be1-4b41-b3cb-4e1661fe6c04', 'Test Klant BV', NULL, 'test.client@voormanapp.test', '06-12345678', NULL, true, '2025-10-17 17:03:15.292162+00', '2025-10-17 17:03:15.292162+00', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'Nederland', 30, 21.00, NULL, NULL),
	('a702aa90-b065-4ac0-97b2-b56fba3f4cb3', 'Test Klant BV', NULL, 'test.client@voormanapp.test', '06-12345678', NULL, true, '2025-10-17 17:15:30.695969+00', '2025-10-17 17:15:30.695969+00', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'Nederland', 30, 21.00, NULL, NULL),
	('013bd396-0b28-48fb-b29f-50520a0bc84f', 'Test Klant BV', NULL, 'test.client@voormanapp.test', '06-12345678', NULL, true, '2025-10-17 17:25:36.056136+00', '2025-10-17 17:25:36.056136+00', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'Nederland', 30, 21.00, NULL, NULL),
	('91e65560-50d7-4212-807a-916732edcc1b', 'Test Klant BV', NULL, 'test.client@voormanapp.test', '06-12345678', NULL, true, '2025-10-18 06:26:31.083955+00', '2025-10-18 06:26:31.083955+00', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'Nederland', 30, 21.00, NULL, NULL);


--
-- Data for Name: client_access; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO "public"."client_access" ("id", "client_portal_user_id", "client_id", "can_approve", "can_reject", "can_view_history", "created_at") VALUES
	('36f619a7-6ab1-4100-97fe-ce7c121cefeb', '23718daa-8b88-4f8b-8b73-663193c3d2b3', 'd55e38cc-c789-41a7-8ba2-d215ee8a2f1a', true, true, true, '2025-10-16 12:55:34.305613+00'),
	('d3d3c939-a9ac-4ca8-a746-c31778454657', '0462db38-ea6a-41ea-95dd-2662b3d85c15', 'd55e38cc-c789-41a7-8ba2-d215ee8a2f1a', true, true, true, '2025-10-17 09:45:29.111543+00');


--
-- Data for Name: staff; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO "public"."staff" ("id", "user_id", "external", "full_name", "email", "phone", "employee_number", "active", "zzp", "zzp_company_name", "zzp_kvk", "zzp_btw", "created_at", "updated_at", "functie") VALUES
	('e4ad039f-3440-4745-853b-06e95e686f1d', '352d91fd-430b-41fa-a8e1-abc1cdc7c703', false, 'Martien strik', 'mediummartien1@gmail.com', NULL, NULL, true, 'false', NULL, NULL, NULL, '2025-10-11 09:22:26.653476+00', '2025-10-15 09:20:43.703481+00', 'VOORMAN'),
	('918356b7-5f92-4fd0-9fcb-aaf938f671d3', '81ed6986-2dfb-4f33-896d-457ada0032cb', false, 'Test', 'test@voormanapp.nl', NULL, NULL, true, 'false', NULL, NULL, NULL, '2025-10-13 10:03:43.634+00', '2025-10-15 09:20:43.703481+00', NULL),
	('cc848174-2b94-4443-baf0-762f70078c3a', '58384cd8-f3b9-42f5-99e2-3369dcc8fb48', false, 'Martienstrik', 'martienstrik@hotmail.com', NULL, NULL, true, 'false', NULL, NULL, NULL, '2025-10-13 10:03:43.98+00', '2025-10-15 09:20:43.703481+00', NULL),
	('61c35979-c4bc-4303-aeb6-615e90363f71', NULL, false, 'Jan de Vries', 'jan@example.nl', '+31612345671', NULL, true, 'false', NULL, NULL, NULL, '2025-10-14 09:20:59.186874+00', '2025-10-15 09:20:43.703481+00', 'VOORMAN'),
	('a88ed2e9-2ba5-45d7-a90c-7472739fe620', NULL, false, 'Kees Bakker', 'kees@example.nl', '+31612345672', NULL, true, 'false', NULL, NULL, NULL, '2025-10-14 09:20:59.186874+00', '2025-10-15 09:20:43.703481+00', 'MACHINIST'),
	('278d20c7-72f1-49e5-b0a4-d83def2eeaba', NULL, false, 'Piet Smit', 'piet@example.nl', '+31612345673', NULL, true, 'false', NULL, NULL, NULL, '2025-10-14 09:20:59.186874+00', '2025-10-15 09:20:43.703481+00', 'GRONDWERKER'),
	('301f01e9-cacb-4f33-9ae7-5db0bcec75be', NULL, true, 'Dirk Peters', 'dirk@zzp.nl', '+31612345675', NULL, true, 'false', NULL, NULL, NULL, '2025-10-14 09:20:59.186874+00', '2025-10-15 09:20:43.703481+00', 'MACHINIST'),
	('c6860ff9-3832-4e9e-ae53-e7c58d588065', NULL, false, 'Henk de Jong', 'henk@example.nl', '+31612345674', NULL, true, 'true', NULL, NULL, NULL, '2025-10-14 09:20:59.186874+00', '2025-10-15 09:40:15.156588+00', 'STRATENMAKER'),
	('d83b45cb-19c5-42b5-994e-51396b6a3ce6', NULL, false, 'ZZP test 1', 'zzptest1@gmail.com', '1234', NULL, true, 'true', 'testbedrijf1', '123456', 'nltest1234', '2025-10-15 09:41:43.631099+00', '2025-10-15 18:27:41.346846+00', 'MACHINIST'),
	('e2907d46-f48f-4fd5-ba55-ae2cfbf17899', NULL, false, 'Martien ZZP-er', 'martienzzp@test.nl', '1234', NULL, true, 'true', 'Martienzzpbedrijf', '123456', 'nl123456', '2025-10-15 09:46:24.383088+00', '2025-10-15 18:27:41.346846+00', 'MACHINIST'),
	('aa1e30c9-3d0a-4fe2-92d1-d490c71121a4', '5fed519f-a84f-4446-aa67-8fd2b52ed4ca', false, 'Test Voorman', 'test@voormanapp.dev', NULL, NULL, true, NULL, NULL, NULL, NULL, '2025-10-17 17:15:31.052423+00', '2025-10-17 17:15:31.052423+00', 'VOORMAN');


--
-- Data for Name: foreman_locations; Type: TABLE DATA; Schema: public; Owner: postgres
--



--
-- Data for Name: foreman_workers; Type: TABLE DATA; Schema: public; Owner: postgres
--



--
-- Data for Name: functions; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO "public"."functions" ("id", "code", "label", "description", "created_at", "code_temp", "is_active", "updated_at") VALUES
	('0fd79060-0f19-4e05-89bf-96b000cd7d44', 'VOORMAN', 'Voorman', 'Projectleider en teamcoördinator', '2025-10-10 08:18:06.359578+00', 'VOORMAN', true, '2025-10-16 13:07:08.040728+00'),
	('66b27ffd-8cc7-4ca8-9efa-d829f6f565a4', 'MACHINIST', 'Machinist', 'Machine operator', '2025-10-10 08:18:06.359578+00', 'MACHINIST', true, '2025-10-16 13:07:08.040728+00'),
	('8c91cd6d-6174-44f0-81a8-06142e213d9a', 'GRONDWERKER', 'Grondwerker', 'Grondwerk en funderingen', '2025-10-10 08:18:06.359578+00', 'GRONDWERKER', true, '2025-10-16 13:07:08.040728+00'),
	('eb99f80e-4a39-403f-9945-4c9a50158c16', 'STRATENMAKER', 'Stratenmaker', 'Bestrating specialist', '2025-10-10 08:18:06.359578+00', 'STRATENMAKER', true, '2025-10-16 13:07:08.040728+00'),
	('bf1ddc93-0841-4ea5-abe0-0fb6135bc96a', 'TIMMERMAN', 'Timmerman', 'Algemene timmerwerk en kozijnen', '2025-10-16 13:05:28.437976+00', NULL, true, '2025-10-16 13:07:08.040728+00'),
	('3216f8e4-52e5-476a-b865-8f9a6808b2d7', 'METSELAAR', 'Metselaar', 'Metselwerk en voegwerk', '2025-10-16 13:05:28.437976+00', NULL, true, '2025-10-16 13:07:08.040728+00'),
	('e1bcc204-021f-456d-9597-d5202ac8ce46', 'LOODGIETER', 'Loodgieter', 'Sanitair en leidingwerk', '2025-10-16 13:05:28.437976+00', NULL, true, '2025-10-16 13:07:08.040728+00'),
	('1b141056-6f27-4fd7-9dd2-6b3c19ff1392', 'ELECTRICIEN', 'Electriciën', 'Elektrische installaties', '2025-10-16 13:05:28.437976+00', NULL, true, '2025-10-16 13:07:08.040728+00'),
	('ec68bf21-f985-4a06-9fe0-a5b78c7b8761', 'SCHILDER', 'Schilder', 'Schilderwerk binnen en buiten', '2025-10-16 13:05:28.437976+00', NULL, true, '2025-10-16 13:07:08.040728+00'),
	('fab6df9a-be05-4dec-8684-5e2367a651eb', 'STUKADOOR', 'Stukadoor', 'Pleisterwerk en afwerking', '2025-10-16 13:05:28.437976+00', NULL, true, '2025-10-16 13:07:08.040728+00'),
	('80b76974-11e4-46e1-80cf-010f67e32bf9', 'TEGELZETTER', 'Tegelzetter', 'Tegelwerk vloeren en wanden', '2025-10-16 13:05:28.437976+00', NULL, true, '2025-10-16 13:07:08.040728+00'),
	('a3a9c267-fc71-48ca-89ac-c877320b9a66', 'MONTEUR', 'Monteur', 'Algemene montage en assemblage', '2025-10-16 13:05:28.437976+00', NULL, true, '2025-10-16 13:07:08.040728+00'),
	('4652d0d7-d4c8-4020-92e3-b41bfd2e0ffc', 'HULPKRACHT', 'Hulpkracht', 'Algemene ondersteuning en hulpwerk', '2025-10-16 13:05:28.437976+00', NULL, true, '2025-10-16 13:07:08.040728+00'),
	('173130d4-2144-497f-8709-6b16cf5079ea', 'KRAANMACHINIST', 'Kraanmachinist', 'Bedienen van kraanmachines', '2025-10-16 13:05:28.437976+00', NULL, true, '2025-10-16 13:07:08.040728+00'),
	('4df83085-f616-4916-a799-95bd0011cab2', 'HEFTRUCK_CHAUFFEUR', 'Heftruck Chauffeur', 'Bedienen van heftrucks', '2025-10-16 13:05:28.437976+00', NULL, true, '2025-10-16 13:07:08.040728+00'),
	('c18a0743-fcc3-452e-8921-e19f08efcacb', 'CHAUFFEUR', 'Chauffeur', 'Transport en logistiek', '2025-10-16 13:05:28.437976+00', NULL, true, '2025-10-16 13:07:08.040728+00');


--
-- Data for Name: has_active_column; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO "public"."has_active_column" ("exists") VALUES
	(false);


--
-- Data for Name: projects; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO "public"."projects" ("id", "client_id", "name", "code", "description", "active", "created_at", "updated_at") VALUES
	('760bc155-6c21-4e11-ac9b-36e08e2375ec', 'd55e38cc-c789-41a7-8ba2-d215ee8a2f1a', 'Stadsbrug Renovatie', 'BRUG-001', 'Renovatie noord- en zuidzijde', true, '2025-10-10 08:11:35.752078+00', '2025-10-17 06:50:34.726199+00'),
	('22222222-2222-2222-2222-222222222222', 'd55e38cc-c789-41a7-8ba2-d215ee8a2f1a', 'Stadsbrug Renovatie', 'SBR2025', 'Renovatie van de stadsbrug', true, '2025-10-14 09:19:27.600662+00', '2025-10-17 06:50:34.726199+00'),
	('014b1ccd-7391-4c02-96af-08609c02eac6', 'c7419494-d8df-42a0-aa09-0bc5b68eef35', 'Test Project 2025-10-17 18:55', 'PRJ-146735', 'Automatisch gegenereerd test project voor workflow testing', true, '2025-10-17 16:55:45.54423+00', '2025-10-17 16:55:45.54423+00'),
	('cc965031-e0ff-4472-8982-02a57a5974e9', '63c3df37-764d-44fc-9f02-5428d8e50c8e', 'Test Project 2025-10-17 19:00', 'PRJ-425985', 'Automatisch gegenereerd test project voor workflow testing', true, '2025-10-17 17:00:24.638201+00', '2025-10-17 17:00:24.638201+00'),
	('86f8426d-856b-48ec-abe7-c4a15a4e3d4a', '7985bfae-0be1-4b41-b3cb-4e1661fe6c04', 'Test Project 2025-10-17 19:03', 'PRJ-596808', 'Automatisch gegenereerd test project voor workflow testing', true, '2025-10-17 17:03:15.462015+00', '2025-10-17 17:03:15.462015+00'),
	('c7addc04-55b3-4236-bd14-4bc3db281f1e', 'a702aa90-b065-4ac0-97b2-b56fba3f4cb3', 'Test Project 2025-10-17 19:15', 'PRJ-332208', 'Automatisch gegenereerd test project voor workflow testing', true, '2025-10-17 17:15:30.837377+00', '2025-10-17 17:15:30.837377+00'),
	('3bb1993d-eda6-4e0f-82d9-e96459466844', '013bd396-0b28-48fb-b29f-50520a0bc84f', 'Test Project 2025-10-17 19:25', 'PRJ-937578', 'Automatisch gegenereerd test project voor workflow testing', true, '2025-10-17 17:25:36.198642+00', '2025-10-17 17:25:36.198642+00'),
	('b86b07fb-48ff-44bd-a1e9-7fe11d3ecbd4', '91e65560-50d7-4212-807a-916732edcc1b', 'Test Project 2025-10-18 08:26', 'PRJ-792074', 'Automatisch gegenereerd test project voor workflow testing', true, '2025-10-18 06:26:31.24282+00', '2025-10-18 06:26:31.24282+00');


--
-- Data for Name: locations; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO "public"."locations" ("id", "project_id", "name", "address", "active", "created_at", "updated_at") VALUES
	('82e7959e-f158-439c-8928-a0f747fae015', '760bc155-6c21-4e11-ac9b-36e08e2375ec', 'Locatie Noordzijde', 'Kade 12, 1234 AB Stad', true, '2025-10-10 08:11:35.752078+00', '2025-10-10 08:11:35.752078+00'),
	('5b92cf2f-21e4-4287-8aa0-c7b3bc395f50', '760bc155-6c21-4e11-ac9b-36e08e2375ec', 'Locatie Zuidzijde', 'Zuidkade 8, 1234 AB Stad', true, '2025-10-10 08:11:35.752078+00', '2025-10-10 08:11:35.752078+00'),
	('33333333-3333-3333-3333-333333333331', '22222222-2222-2222-2222-222222222222', 'Locatie Noord', 'Noordstraat 123', true, '2025-10-14 09:19:27.600662+00', '2025-10-14 09:19:27.600662+00'),
	('33333333-3333-3333-3333-333333333332', '22222222-2222-2222-2222-222222222222', 'Locatie Zuid', 'Zuidplein 456', true, '2025-10-14 09:19:27.600662+00', '2025-10-14 09:19:27.600662+00'),
	('b90fb4bd-907c-4ef8-8035-5aaadfeab62e', '86f8426d-856b-48ec-abe7-c4a15a4e3d4a', 'Test Locatie', 'Test Straat 1, Amsterdam', true, '2025-10-17 17:03:15.740949+00', '2025-10-17 17:03:15.740949+00'),
	('194fca1d-ac96-441c-b1b8-3c95d2d503d3', 'c7addc04-55b3-4236-bd14-4bc3db281f1e', 'Test Locatie', 'Test Straat 1, Amsterdam', true, '2025-10-17 17:15:31.253479+00', '2025-10-17 17:15:31.253479+00'),
	('03dde8d9-7f9b-4748-9ee4-9a3d9a5b6691', '3bb1993d-eda6-4e0f-82d9-e96459466844', 'Test Locatie', 'Test Straat 1, Amsterdam', true, '2025-10-17 17:25:36.518357+00', '2025-10-17 17:25:36.518357+00'),
	('795dc384-5e87-4ab2-9fd3-a6ab57c2379d', 'b86b07fb-48ff-44bd-a1e9-7fe11d3ecbd4', 'Test Locatie', 'Test Straat 1, Amsterdam', true, '2025-10-18 06:26:31.563948+00', '2025-10-18 06:26:31.563948+00');


--
-- Data for Name: machines; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO "public"."machines" ("id", "name", "description", "unit", "license_plate", "active", "created_at", "updated_at") VALUES
	('b1711072-556c-45bb-a223-c4f958c45347', 'Hitachi ZX210LC', 'Graafmachine 21t', 'HOUR', 'KRN-021', true, '2025-10-10 08:18:06.359578+00', '2025-10-10 08:18:06.359578+00'),
	('11111111-1111-1111-1111-111111111111', 'Graafmachine CAT 320', 'Rupsen graafmachine', 'HOUR', 'AB-123-CD', true, '2025-10-14 09:22:55.9773+00', '2025-10-14 09:22:55.9773+00'),
	('22222222-2222-2222-2222-222222222222', 'Dumper Volvo A25', 'Kiep dumper', 'HOUR', 'EF-456-GH', true, '2025-10-14 09:22:55.9773+00', '2025-10-14 09:22:55.9773+00'),
	('33333333-3333-3333-3333-333333333333', 'Compactor Bomag', 'Wals/compactor', 'DAY', 'IJ-789-KL', true, '2025-10-14 09:22:55.9773+00', '2025-10-14 09:22:55.9773+00');


--
-- Data for Name: overtime_hours; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO "public"."overtime_hours" ("id", "timesheet_id", "overtime_type", "qty_hours", "qty_days", "notes", "created_at", "updated_at", "timesheet_entry_id", "day", "hours", "minutes", "confirmed") VALUES
	('ca44cedc-6e65-425d-9123-c87a712bbba5', 'e52eb32b-3534-4d89-b847-98f1ff064598', 'weekdag', 2.50, 0.00, 'Extra uren maandag', '2025-10-11 13:59:18.347474+00', '2025-10-11 13:59:18.347474+00', NULL, NULL, 0, 0, false),
	('e9dfd245-fdd9-40e2-ab7b-2e88ba43dee6', 'e52eb32b-3534-4d89-b847-98f1ff064598', 'zaterdag', 0.00, 1.00, 'Hele dag zaterdag gewerkt', '2025-10-11 13:59:18.347474+00', '2025-10-11 13:59:18.347474+00', NULL, NULL, 0, 0, false),
	('33bc1098-542f-4b4d-9a39-f00310085b74', 'e52eb32b-3534-4d89-b847-98f1ff064598', 'zondag', 4.00, 0.00, 'Zondag ochtend', '2025-10-11 13:59:18.347474+00', '2025-10-11 13:59:18.347474+00', NULL, NULL, 0, 0, false),
	('6c999b5e-d456-433b-9c37-f10d45d53a03', 'c01fea0d-4ccf-47e5-ba16-df0db347a346', 'zaterdag', 0.50, 0.00, '', '2025-10-11 14:56:22.388559+00', '2025-10-11 14:56:22.388559+00', NULL, NULL, 0, 0, false),
	('1aaca323-9227-4c04-bd82-574ae3e1b601', 'b7cb3678-1163-40e9-a9c8-ef4791ca28e2', 'weekdag', 0.00, 0.00, '', '2025-10-11 18:45:52.503385+00', '2025-10-18 10:58:34.492599+00', NULL, 'Di', 1, 0, true),
	('03dc9b25-831d-43fc-94b0-3ee884585e5f', 'f16fa8d7-b19e-4e44-aee5-e89ea8540daa', 'weekdag', 0.00, 0.00, '', '2025-10-11 18:53:26.49096+00', '2025-10-18 10:58:34.492599+00', NULL, 'Di', 1, 0, true);


--
-- Data for Name: pdf_configuration; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO "public"."pdf_configuration" ("id", "company_name", "company_logo_url", "company_address", "company_phone", "company_email", "company_website", "header_color", "accent_color", "text_color", "title_font_size", "header_font_size", "body_font_size", "small_font_size", "regular_hourly_rate", "zzp_hourly_rate", "overtime_multiplier", "weekend_multiplier", "pdf_title", "worker_section_title", "equipment_section_title", "total_section_title", "notes_section_title", "label_client", "label_project", "label_location", "label_status", "label_function", "label_hours", "label_break", "label_rate", "label_cost", "label_overtime", "label_notes", "label_total_hours", "label_total_cost", "status_draft", "status_submitted", "status_locked", "show_footer", "footer_text", "show_page_numbers", "show_rates", "show_costs", "show_break_minutes", "show_overtime", "show_zzp_badge", "created_at", "updated_at", "updated_by") VALUES
	('00000000-0000-0000-0000-000000000001', 'ForemanApp', NULL, NULL, NULL, NULL, NULL, '#2563eb', '#3b82f6', '#1f2937', 18, 14, 10, 8, 50.00, 75.00, 1.50, 2.00, 'Dagstaat', 'Medewerkers & Kosten', 'Overig Materieel', 'Totaal Overzicht', 'Opmerkingen', 'Klant', 'Project', 'Locatie', 'Status', 'Functie', 'Uren', 'Pauze', 'Tarief', 'Kosten', 'Overuren', 'Bijzonderheden', 'Totaal Uren', 'Totale Kosten', 'Concept', 'Opgeslagen', 'Vergrendeld', true, NULL, true, true, true, true, true, true, '2025-10-15 09:20:43.642706+00', '2025-10-15 09:20:43.642706+00', NULL);


--
-- Data for Name: profiles; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO "public"."profiles" ("id", "full_name", "email", "phone", "created_at", "updated_at") VALUES
	('352d91fd-430b-41fa-a8e1-abc1cdc7c703', 'Martien strik', 'mediummartien1@gmail.com', '', '2025-10-11 09:22:45.894305+00', '2025-10-11 09:22:45.894305+00'),
	('58384cd8-f3b9-42f5-99e2-3369dcc8fb48', 'Martien strik', 'martienstrik@hotmail.com', '', '2025-10-13 08:20:37.837058+00', '2025-10-13 08:20:37.837058+00'),
	('81ed6986-2dfb-4f33-896d-457ada0032cb', 'Test Gebruiker', 'test@voormanapp.nl', '', '2025-10-13 08:28:33.362225+00', '2025-10-13 08:28:33.362225+00'),
	('16b2da2b-1f97-420a-9420-9c17763068da', 'Test Gebruiker', 'klantportaal@test.nl', '+31612345678', '2025-10-16 12:34:52.264057+00', '2025-10-16 12:34:52.264057+00'),
	('46b6c97f-c741-422b-baf9-463b9421f98f', 'Test User', 'test-1760620988102@example.com', '', '2025-10-16 13:23:07.00069+00', '2025-10-16 13:23:07.00069+00'),
	('5fed519f-a84f-4446-aa67-8fd2b52ed4ca', '', 'test@voormanapp.dev', '', '2025-10-17 14:28:15.891062+00', '2025-10-17 14:28:15.891062+00');


--
-- Data for Name: rate_cards; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO "public"."rate_cards" ("id", "scope", "scope_id", "function_id", "machine_id", "rate_hour", "rate_day", "currency", "valid_from", "valid_until", "created_at", "updated_at", "is_zzp_rate") VALUES
	('ca3f7fb6-610c-41a0-91b2-1b65ebf2386b', 'GLOBAL', NULL, NULL, 'b1711072-556c-45bb-a223-c4f958c45347', NULL, 520.00, 'EUR', '2025-10-10', NULL, '2025-10-10 08:21:01.589756+00', '2025-10-10 08:21:01.589756+00', false),
	('9afeaba2-0711-4146-a923-15fd2f2d77cc', 'GLOBAL', NULL, '0fd79060-0f19-4e05-89bf-96b000cd7d44', NULL, 75.00, NULL, 'EUR', '2025-01-01', '2025-12-31', '2025-10-14 09:24:22.901684+00', '2025-10-14 09:24:22.901684+00', false),
	('f0cb1414-4b5b-4762-823b-b4d1709f04cc', 'GLOBAL', NULL, '66b27ffd-8cc7-4ca8-9efa-d829f6f565a4', NULL, 65.00, NULL, 'EUR', '2025-01-01', '2025-12-31', '2025-10-14 09:24:22.901684+00', '2025-10-14 09:24:22.901684+00', false),
	('2b3a9ad0-0e7c-4165-b8df-514f5222c711', 'GLOBAL', NULL, '8c91cd6d-6174-44f0-81a8-06142e213d9a', NULL, 50.00, NULL, 'EUR', '2025-01-01', '2025-12-31', '2025-10-14 09:24:22.901684+00', '2025-10-14 09:24:22.901684+00', false),
	('6870961f-8bfb-480f-98f2-d113936b0f0e', 'GLOBAL', NULL, 'eb99f80e-4a39-403f-9945-4c9a50158c16', NULL, 55.00, NULL, 'EUR', '2025-01-01', '2025-12-31', '2025-10-14 09:24:22.901684+00', '2025-10-14 09:24:22.901684+00', false),
	('fbfcc325-7d4f-46f1-b781-089e0c004f82', 'GLOBAL', NULL, NULL, '11111111-1111-1111-1111-111111111111', 120.00, 800.00, 'EUR', '2025-01-01', '2025-12-31', '2025-10-14 09:24:22.901684+00', '2025-10-14 09:24:22.901684+00', false),
	('2c95bde9-136f-472a-8040-d722fa9595ae', 'GLOBAL', NULL, NULL, '22222222-2222-2222-2222-222222222222', 90.00, 600.00, 'EUR', '2025-01-01', '2025-12-31', '2025-10-14 09:24:22.901684+00', '2025-10-14 09:24:22.901684+00', false),
	('5d18dc14-9f90-4294-83a4-05de27325409', 'GLOBAL', NULL, NULL, '33333333-3333-3333-3333-333333333333', 80.00, 550.00, 'EUR', '2025-01-01', '2025-12-31', '2025-10-14 09:24:22.901684+00', '2025-10-14 09:24:22.901684+00', false);


--
-- Data for Name: saved_emails; Type: TABLE DATA; Schema: public; Owner: postgres
--



--
-- Data for Name: timesheets_orphaned_backup; Type: TABLE DATA; Schema: public; Owner: postgres
--



--
-- Data for Name: user_roles; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO "public"."user_roles" ("id", "user_id", "role", "created_at") VALUES
	('4f08b77d-0ad4-404a-945c-3db30ed8875e', '352d91fd-430b-41fa-a8e1-abc1cdc7c703', 'FOREMAN', '2025-10-11 09:22:45.894305+00'),
	('7cb360dc-c9be-4880-9ef0-51a01a5a930d', '58384cd8-f3b9-42f5-99e2-3369dcc8fb48', 'FOREMAN', '2025-10-13 08:20:37.837058+00'),
	('6c19ad1b-3a3f-4f98-9888-6530d57f4bde', '81ed6986-2dfb-4f33-896d-457ada0032cb', 'FOREMAN', '2025-10-13 08:28:33.362225+00'),
	('ee0d455e-7ded-4837-a808-773a625abbb6', '352d91fd-430b-41fa-a8e1-abc1cdc7c703', 'OFFICE', '2025-10-13 16:05:26.125481+00'),
	('e11fd9ba-451a-43f5-8496-b78666909bb7', '58384cd8-f3b9-42f5-99e2-3369dcc8fb48', 'OFFICE', '2025-10-13 16:05:26.125481+00'),
	('004dbb4f-1fc6-44ea-b5db-7889b7747b7a', '81ed6986-2dfb-4f33-896d-457ada0032cb', 'OFFICE', '2025-10-13 16:05:26.125481+00'),
	('420c80f2-175f-4cb5-8ed3-1fabbc9e8d83', '16b2da2b-1f97-420a-9420-9c17763068da', 'FOREMAN', '2025-10-16 12:34:52.264057+00'),
	('d0be1b51-1a12-42dc-b536-567b16b88090', '46b6c97f-c741-422b-baf9-463b9421f98f', 'FOREMAN', '2025-10-16 13:23:07.00069+00'),
	('cf9c4d8a-cba7-4cf9-87f9-e046f75e1584', '58384cd8-f3b9-42f5-99e2-3369dcc8fb48', 'ADMIN', '2025-10-17 09:27:19.548061+00'),
	('3a19c042-f7f6-47df-a598-2e3ac6134491', '5fed519f-a84f-4446-aa67-8fd2b52ed4ca', 'FOREMAN', '2025-10-17 14:28:15.891062+00'),
	('fe6ad054-a2c3-41a5-8e8f-34078d2ae836', '5fed519f-a84f-4446-aa67-8fd2b52ed4ca', 'OFFICE', '2025-10-17 14:30:14.702852+00'),
	('c6d27749-f442-4999-bd15-62f0bc343402', '5fed519f-a84f-4446-aa67-8fd2b52ed4ca', 'ADMIN', '2025-10-18 10:48:31.836206+00');


--
-- Name: Voorman_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('"public"."Voorman_id_seq"', 1, false);


--
-- PostgreSQL database dump complete
--

-- \unrestrict 0deYb26jXhQ8odK8MR88aM6WcOJPg7lHaTZdRtw6BrjhM8sPdqfTBDD9DidGjO3

RESET ALL;
