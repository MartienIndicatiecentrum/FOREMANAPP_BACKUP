INSERT INTO public.clients (id, name, email, address, kvk, billing_email, contact_phone, is_active) VALUES
('11111111-1111-1111-1111-111111111111', 'Gemeente Amsterdam', 'info@amsterdam.nl', 'Amstel 1, 1011 PN Amsterdam', '34366966', 'facturen@amsterdam.nl', '020-5551000', true),
('22222222-2222-2222-2222-222222222222', 'Woningbouwvereniging De Alliantie', 'contact@de-alliantie.nl', 'Postbus 32, 1000 AA Amsterdam', '33292514', 'administratie@de-alliantie.nl', '020-5552000', true),
('33333333-3333-3333-3333-333333333333', 'BAM Utiliteitsbouw', 'info@bam.nl', 'Runnenburg 9, 3981 AZ Bunnik', '56420358', 'projecten@bam.nl', '030-6593939', true),
('44444444-4444-4444-4444-444444444444', 'Schiphol Group', 'aanbesteding@schiphol.nl', 'Evert van de Beekstraat 202, 1118 CP Schiphol', '14015849', 'inkoop@schiphol.nl', '020-6014050', true),
('55555555-5555-5555-5555-555555555555', 'ProRail', 'projecten@prorail.nl', 'Moreelsepark 3, 3511 EP Utrecht', '30124356', 'financien@prorail.nl', '030-2357000', true)
--
INSERT INTO public.projects (id, name, client_id, description, is_active) VALUES
-- Gemeente Amsterdam projecten
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Renovatie Hoofdkantoor', '11111111-1111-1111-1111-111111111111', 'Renovatie van het gemeentehuis aan de Amstel', true),
('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Nieuwe Bibliotheek Zuid', '11111111-1111-1111-1111-111111111111', 'Nieuwbouw bibliotheek in Amsterdam Zuid', true),

-- De Alliantie projecten
--
INSERT INTO public.locations (id, name, project_id, address, is_active) VALUES
-- Renovatie Hoofdkantoor
('a1a1a1a1-a1a1-a1a1-a1a1-a1a1a1a1a1a1', 'Hoofdgebouw', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Amstel 1, 1011 PN Amsterdam', true),
('a2a2a2a2-a2a2-a2a2-a2a2-a2a2a2a2a2a2', 'Bijgebouw Oost', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Amstel 3, 1011 PN Amsterdam', true),

-- Nieuwe Bibliotheek Zuid
--
INSERT INTO public.functions (id, code, name, description, is_active) VALUES
('f0000001-0001-0001-0001-000000000001', 'TIMMERMAN', 'Timmerman', 'Timmerwerkzaamheden', true),
('f0000002-0002-0002-0002-000000000002', 'METSELAAR', 'Metselaar', 'Metselwerkzaamheden', true),
('f0000003-0003-0003-0003-000000000003', 'LOODGIETER', 'Loodgieter', 'Installatie en reparatie leidingen', true),
('f0000004-0004-0004-0004-000000000004', 'ELECTRICIEN', 'Elektricien', 'Elektrische installaties', true),
('f0000005-0005-0005-0005-000000000005', 'SCHILDER', 'Schilder', 'Schilder- en afwerkwerkzaamheden', true),
--
INSERT INTO public.machines (id, name, description, unit, is_active) VALUES
('m0000001-0001-0001-0001-000000000001', 'Torenkraan 40m', 'Torenkraan met 40 meter bereik', 'HOUR', true),
('m0000002-0002-0002-0002-000000000002', 'Mobiele Kraan 25 ton', 'Mobiele kraan 25 ton hijscapaciteit', 'HOUR', true),
('m0000003-0003-0003-0003-000000000003', 'Hoogwerker 18m', 'Schaarhoogwerker tot 18 meter', 'DAY', true),
('m0000004-0004-0004-0004-000000000004', 'Minigraver 3 ton', 'Minigraver 3 ton graafgewicht', 'DAY', true),
('m0000005-0005-0005-0005-000000000005', 'Dumper 1.5 ton', 'Rupsendumper 1.5 ton laadvermogen', 'DAY', true),
--
INSERT INTO public.staff (id, user_id, name, email, hourly_rate, zzp, is_active) VALUES
('s0000001-0001-0001-0001-000000000001', NULL, 'Jan Jansen', 'jan.jansen@voormanapp.nl', 45.00, false, true),
('s0000002-0002-0002-0002-000000000002', NULL, 'Piet Pietersen', 'piet.pietersen@voormanapp.nl', 48.00, false, true),
('s0000003-0003-0003-0003-000000000003', NULL, 'Klaas de Vries', 'klaas.devries@voormanapp.nl', 42.00, false, true),
('s0000004-0004-0004-0004-000000000004', NULL, 'Mohamed El Amrani', 'mohamed.elamrani@voormanapp.nl', 50.00, false, true),
('s0000005-0005-0005-0005-000000000005', NULL, 'Lisa van der Berg', 'lisa.vandeberg@voormanapp.nl', 46.00, false, true),
--
INSERT INTO public.rate_cards (id, function_id, machine_id, rate, scope, client_id, project_id, valid_from, is_active) VALUES
-- Functies
('r0000001-0001-0001-0001-000000000001', 'f0000001-0001-0001-0001-000000000001', NULL, 65.00, 'GLOBAL', NULL, NULL, '2025-01-01', true), -- Timmerman
('r0000002-0002-0002-0002-000000000002', 'f0000002-0002-0002-0002-000000000002', NULL, 68.00, 'GLOBAL', NULL, NULL, '2025-01-01', true), -- Metselaar
('r0000003-0003-0003-0003-000000000003', 'f0000003-0003-0003-0003-000000000003', NULL, 70.00, 'GLOBAL', NULL, NULL, '2025-01-01', true), -- Loodgieter
('r0000004-0004-0004-0004-000000000004', 'f0000004-0004-0004-0004-000000000004', NULL, 72.00, 'GLOBAL', NULL, NULL, '2025-01-01', true), -- Elektricien
--
INSERT INTO public.timesheets (id, week_number, year, date, location_id, project_id, foreman_id, status, notes, submitted_at, approved_at, approved_by, created_at, updated_at) VALUES
  ('1ee49046-f9ce-4491-a609-eb645a326a42', 43, 2025, '2025-10-22', 'e1e1e1e1-e1e1-e1e1-e1e1-e1e1e1e1e1e1', NULL, 's0000001-0001-0001-0001-000000000001', 'APPROVED', '', '2025-10-22T14:53:34.944+00:00', '2025-10-22T14:53:36.861+00:00', NULL, '2025-10-22T14:53:34.957695+00:00', '2025-10-22T14:53:34.957695+00:00'),
  ('2c3dd656-22f5-45f3-ac27-67582192f5c7', 42, 2025, '2025-10-19', 'e1e1e1e1-e1e1-e1e1-e1e1-e1e1e1e1e1e1', NULL, 's0000001-0001-0001-0001-000000000001', 'APPROVED', '', '2025-10-22T15:00:26.16+00:00', '2025-10-22T15:00:28.023+00:00', NULL, '2025-10-22T15:00:26.167598+00:00', '2025-10-22T15:00:26.167598+00:00')
ON CONFLICT (id) DO NOTHING;

-- ========================================
--
INSERT INTO public.timesheet_entries (id, timesheet_id, staff_id, function_id, hours_decimal, regular_hours, overtime_hours, notes, created_at, updated_at) VALUES
  ('c584f45e-0317-4000-a3ec-af51a922a353', '1ee49046-f9ce-4491-a609-eb645a326a42', 's0000001-0001-0001-0001-000000000001', 'f0000001-0001-0001-0001-000000000001', 0, 8, 0, '', '2025-10-22T14:53:35.059682+00:00', '2025-10-22T14:53:35.059682+00:00'),
  ('a08658bc-ed81-4ce5-8472-dae0dce0404b', '2c3dd656-22f5-45f3-ac27-67582192f5c7', 's0000001-0001-0001-0001-000000000001', 'f0000002-0002-0002-0002-000000000002', 0, 8, 0, '', '2025-10-22T15:00:26.207821+00:00', '2025-10-22T15:00:26.207821+00:00')
ON CONFLICT (id) DO NOTHING;

-- ========================================
--
INSERT INTO public.weekly_statements (id, week_number, year, project_id, location_id, total_hours, total_cost, status, notes, created_at, updated_at) VALUES
  ('3ab8a807-259f-4e3f-a9a3-0035be4d22e5', 43, 2025, 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'e1e1e1e1-e1e1-e1e1-e1e1-e1e1e1e1e1e1', 8, 360, 'APPROVED', NULL, '2025-10-22T14:53:36.923506+00:00', '2025-10-22T14:53:36.923506+00:00'),
  ('661fe12c-5ba1-41f8-af26-4c58cc8dd947', 42, 2025, 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'e1e1e1e1-e1e1-e1e1-e1e1-e1e1e1e1e1e1', 8, 360, 'APPROVED', NULL, '2025-10-22T15:00:28.058616+00:00', '2025-10-22T15:00:28.058616+00:00')
ON CONFLICT (id) DO NOTHING;

-- ========================================
--
INSERT INTO public.work_orders (id, work_order_number, client_id, project_id, weekly_statement_id, status, total_amount, description, sent_at, approved_at, rejected_at, invoice_sent_at, invoice_sent_to_email, invoice_number, created_at, updated_at, timesheet_id, total_costs, total_hours, btw_percentage, btw_amount, total_including_btw, expiry_date) VALUES
  ('0a9f7024-2ea4-4225-a85c-f522158cba08', 'WO-2025-0001', '33333333-3333-3333-3333-333333333333', 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', '3ab8a807-259f-4e3f-a9a3-0035be4d22e5', 'SENT', 360, NULL, '2025-10-22T14:53:45.869+00:00', NULL, NULL, NULL, NULL, NULL, '2025-10-22T14:53:36.961152+00:00', '2025-10-22T14:53:36.961152+00:00', NULL, 0, 0, 21, 0, 0, '2025-10-29'),
  ('660dde2a-9e58-4d18-9663-86f21fa448cf', 'WO-2025-0004', '33333333-3333-3333-3333-333333333333', NULL, NULL, 'SENT', NULL, NULL, '2025-10-22T14:59:13.059+00:00', NULL, NULL, NULL, NULL, NULL, '2025-10-22T14:56:22.192552+00:00', '2025-10-22T14:56:22.192552+00:00', '1ee49046-f9ce-4491-a609-eb645a326a42', 800, 16, 21, 168, 968, '2025-12-31'),
  ('4ca053c3-d702-4881-9a3c-2bfc1b9627aa', 'WO-2025-0002', '33333333-3333-3333-3333-333333333333', 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', '661fe12c-5ba1-41f8-af26-4c58cc8dd947', 'SENT', 360, NULL, '2025-10-22T15:01:14.588+00:00', NULL, NULL, NULL, NULL, NULL, '2025-10-22T15:00:28.086193+00:00', '2025-10-22T15:00:28.086193+00:00', NULL, 0, 0, 21, 0, 0, '2025-10-29'),
  ('5d9403e5-c0b9-4592-b10f-8eae51703db4', 'WO-2025-0005', '33333333-3333-3333-3333-333333333333', NULL, NULL, 'APPROVED', NULL, NULL, '2025-10-22T15:11:10.138+00:00', '2025-10-22T15:11:10.139+00:00', NULL, NULL, NULL, NULL, '2025-10-22T15:11:10.167553+00:00', '2025-10-22T15:11:10.167553+00:00', NULL, 1200, 24, 21, 252, 1452, '2025-12-31')
ON CONFLICT (id) DO NOTHING;
