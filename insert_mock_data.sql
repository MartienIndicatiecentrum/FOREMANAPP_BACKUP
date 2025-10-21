-- Mock Data voor VoormanApp
-- Dit script voegt test data toe voor klanten, projecten, locaties, personeel, functies, machines en tarieven

-- ========================================
-- 1. CLIENTS (Klanten)
-- ========================================

INSERT INTO public.clients (id, name, email, address, kvk, billing_email, contact_phone, is_active) VALUES
('11111111-1111-1111-1111-111111111111', 'Gemeente Amsterdam', 'info@amsterdam.nl', 'Amstel 1, 1011 PN Amsterdam', '34366966', 'facturen@amsterdam.nl', '020-5551000', true),
('22222222-2222-2222-2222-222222222222', 'Woningbouwvereniging De Alliantie', 'contact@de-alliantie.nl', 'Postbus 32, 1000 AA Amsterdam', '33292514', 'administratie@de-alliantie.nl', '020-5552000', true),
('33333333-3333-3333-3333-333333333333', 'BAM Utiliteitsbouw', 'info@bam.nl', 'Runnenburg 9, 3981 AZ Bunnik', '56420358', 'projecten@bam.nl', '030-6593939', true),
('44444444-4444-4444-4444-444444444444', 'Schiphol Group', 'aanbesteding@schiphol.nl', 'Evert van de Beekstraat 202, 1118 CP Schiphol', '14015849', 'inkoop@schiphol.nl', '020-6014050', true),
('55555555-5555-5555-5555-555555555555', 'ProRail', 'projecten@prorail.nl', 'Moreelsepark 3, 3511 EP Utrecht', '30124356', 'financien@prorail.nl', '030-2357000', true)
ON CONFLICT (id) DO NOTHING;

-- ========================================
-- 2. PROJECTS (Projecten)
-- ========================================

INSERT INTO public.projects (id, name, client_id, description, is_active) VALUES
-- Gemeente Amsterdam projecten
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Renovatie Hoofdkantoor', '11111111-1111-1111-1111-111111111111', 'Renovatie van het gemeentehuis aan de Amstel', true),
('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Nieuwe Bibliotheek Zuid', '11111111-1111-1111-1111-111111111111', 'Nieuwbouw bibliotheek in Amsterdam Zuid', true),

-- De Alliantie projecten
('cccccccc-cccc-cccc-cccc-cccccccccccc', 'Woningbouw IJburg', '22222222-2222-2222-2222-222222222222', 'Nieuwbouw 120 sociale huurwoningen', true),
('dddddddd-dddd-dddd-dddd-dddddddddddd', 'Renovatie Complex Noord', '22222222-2222-2222-2222-222222222222', 'Groot onderhoud 80 woningen Amsterdam Noord', true),

-- BAM projecten
('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'Kantoorpand Utrecht CS', '33333333-3333-3333-3333-333333333333', 'Nieuwbouw kantoorgebouw naast Utrecht CS', true),

-- Schiphol projecten
('ffffffff-ffff-ffff-ffff-ffffffffffff', 'Terminal Uitbreiding', '44444444-4444-4444-4444-444444444444', 'Uitbreiding gate area Schiphol Plaza', true),

-- ProRail projecten
('10101010-1010-1010-1010-101010101010', 'Spoorvernieuwing A10', '55555555-5555-5555-5555-555555555555', 'Vernieuwing spoorinfrastructuur A10 corridor', true)
ON CONFLICT (id) DO NOTHING;

-- ========================================
-- 3. LOCATIONS (Locaties)
-- ========================================

INSERT INTO public.locations (id, name, project_id, address, is_active) VALUES
-- Renovatie Hoofdkantoor
('a1a1a1a1-a1a1-a1a1-a1a1-a1a1a1a1a1a1', 'Hoofdgebouw', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Amstel 1, 1011 PN Amsterdam', true),
('a2a2a2a2-a2a2-a2a2-a2a2-a2a2a2a2a2a2', 'Bijgebouw Oost', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Amstel 3, 1011 PN Amsterdam', true),

-- Nieuwe Bibliotheek Zuid
('b1b1b1b1-b1b1-b1b1-b1b1-b1b1b1b1b1b1', 'Bouwterrein Bibliotheek', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'De Boelelaan 1105, 1081 HV Amsterdam', true),

-- Woningbouw IJburg
('c1c1c1c1-c1c1-c1c1-c1c1-c1c1c1c1c1c1', 'Bouwlocatie Blok A', 'cccccccc-cccc-cccc-cccc-cccccccccccc', 'IJburglaan 1, 1087 AA Amsterdam', true),
('c2c2c2c2-c2c2-c2c2-c2c2-c2c2c2c2c2c2', 'Bouwlocatie Blok B', 'cccccccc-cccc-cccc-cccc-cccccccccccc', 'IJburglaan 50, 1087 AA Amsterdam', true),

-- Renovatie Complex Noord
('d1d1d1d1-d1d1-d1d1-d1d1-d1d1d1d1d1d1', 'Complex Noord-West', 'dddddddd-dddd-dddd-dddd-dddddddddddd', 'Buikslotermeerplein 1, 1025 ET Amsterdam', true),

-- Kantoorpand Utrecht CS
('e1e1e1e1-e1e1-e1e1-e1e1-e1e1e1e1e1e1', 'Bouwplaats Stationsgebied', 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'Croeselaan 1, 3521 BJ Utrecht', true),

-- Terminal Uitbreiding
('f1f1f1f1-f1f1-f1f1-f1f1-f1f1f1f1f1f1', 'Gate Area Noord', 'ffffffff-ffff-ffff-ffff-ffffffffffff', 'Vertrekpassage, 1118 AX Schiphol', true),

-- Spoorvernieuwing A10
('01010101-0101-0101-0101-010101010101', 'Traject A10 Zuid', '10101010-1010-1010-1010-101010101010', 'A10 km 12-15, Amsterdam', true)
ON CONFLICT (id) DO NOTHING;

-- ========================================
-- 4. FUNCTIONS (Functie codes)
-- ========================================

INSERT INTO public.functions (id, code, name, description, is_active) VALUES
('f0000001-0001-0001-0001-000000000001', 'TIMMERMAN', 'Timmerman', 'Timmerwerkzaamheden', true),
('f0000002-0002-0002-0002-000000000002', 'METSELAAR', 'Metselaar', 'Metselwerkzaamheden', true),
('f0000003-0003-0003-0003-000000000003', 'LOODGIETER', 'Loodgieter', 'Installatie en reparatie leidingen', true),
('f0000004-0004-0004-0004-000000000004', 'ELECTRICIEN', 'Elektricien', 'Elektrische installaties', true),
('f0000005-0005-0005-0005-000000000005', 'SCHILDER', 'Schilder', 'Schilder- en afwerkwerkzaamheden', true),
('f0000006-0006-0006-0006-000000000006', 'STUKADOOR', 'Stukadoor', 'Pleister- en stucwerkzaamheden', true),
('f0000007-0007-0007-0007-000000000007', 'VOEGER', 'Voeger', 'Voegwerkzaamheden', true),
('f0000008-0008-0008-0008-000000000008', 'GRONDWERKER', 'Grondwerker', 'Grondwerk en funderingen', true),
('f0000009-0009-0009-0009-000000000009', 'KRAANMACHINIST', 'Kraanmachinist', 'Bediening hijskranen', true),
('f0000010-0010-0010-0010-000000000010', 'HULP', 'Bouwvakker/Hulp', 'Algemene bouwwerkzaamheden', true)
ON CONFLICT (id) DO NOTHING;

-- ========================================
-- 5. MACHINES (Machines/Equipment)
-- ========================================

INSERT INTO public.machines (id, name, description, unit, is_active) VALUES
('m0000001-0001-0001-0001-000000000001', 'Torenkraan 40m', 'Torenkraan met 40 meter bereik', 'HOUR', true),
('m0000002-0002-0002-0002-000000000002', 'Mobiele Kraan 25 ton', 'Mobiele kraan 25 ton hijscapaciteit', 'HOUR', true),
('m0000003-0003-0003-0003-000000000003', 'Hoogwerker 18m', 'Schaarhoogwerker tot 18 meter', 'DAY', true),
('m0000004-0004-0004-0004-000000000004', 'Minigraver 3 ton', 'Minigraver 3 ton graafgewicht', 'DAY', true),
('m0000005-0005-0005-0005-000000000005', 'Dumper 1.5 ton', 'Rupsendumper 1.5 ton laadvermogen', 'DAY', true),
('m0000006-0006-0006-0006-000000000006', 'Betonmixer 300L', 'Betonmixer 300 liter', 'DAY', true),
('m0000007-0007-0007-0007-000000000007', 'Hei-installatie', 'Heistelling voor palen', 'HOUR', true),
('m0000008-0008-0008-0008-000000000008', 'Steiger Pakket', 'Complete steigerconstructie per dag', 'DAY', true)
ON CONFLICT (id) DO NOTHING;

-- ========================================
-- 6. STAFF (Personeel)
-- ========================================

INSERT INTO public.staff (id, user_id, name, email, hourly_rate, zzp, is_active) VALUES
('s0000001-0001-0001-0001-000000000001', NULL, 'Jan Jansen', 'jan.jansen@voormanapp.nl', 45.00, false, true),
('s0000002-0002-0002-0002-000000000002', NULL, 'Piet Pietersen', 'piet.pietersen@voormanapp.nl', 48.00, false, true),
('s0000003-0003-0003-0003-000000000003', NULL, 'Klaas de Vries', 'klaas.devries@voormanapp.nl', 42.00, false, true),
('s0000004-0004-0004-0004-000000000004', NULL, 'Mohamed El Amrani', 'mohamed.elamrani@voormanapp.nl', 50.00, false, true),
('s0000005-0005-0005-0005-000000000005', NULL, 'Lisa van der Berg', 'lisa.vandeberg@voormanapp.nl', 46.00, false, true),
('s0000006-0006-0006-0006-000000000006', NULL, 'Ahmed Hassan', 'ahmed.hassan@zzp.nl', 55.00, true, true),
('s0000007-0007-0007-0007-000000000007', NULL, 'Sophie Bakker', 'sophie.bakker@zzp.nl', 52.00, true, true),
('s0000008-0008-0008-0008-000000000008', NULL, 'Marco Visser', 'marco.visser@voormanapp.nl', 44.00, false, true),
('s0000009-0009-0009-0009-000000000009', NULL, 'Anna de Jong', 'anna.dejong@voormanapp.nl', 47.00, false, true),
('s0000010-0010-0010-0010-000000000010', NULL, 'Tom Hendriks', 'tom.hendriks@voormanapp.nl', 41.00, false, true)
ON CONFLICT (id) DO NOTHING;

-- ========================================
-- 7. RATE CARDS (Tarieven)
-- ========================================

-- Globale tarieven voor functies
INSERT INTO public.rate_cards (id, function_id, machine_id, rate, scope, client_id, project_id, valid_from, is_active) VALUES
-- Functies
('r0000001-0001-0001-0001-000000000001', 'f0000001-0001-0001-0001-000000000001', NULL, 65.00, 'GLOBAL', NULL, NULL, '2025-01-01', true), -- Timmerman
('r0000002-0002-0002-0002-000000000002', 'f0000002-0002-0002-0002-000000000002', NULL, 68.00, 'GLOBAL', NULL, NULL, '2025-01-01', true), -- Metselaar
('r0000003-0003-0003-0003-000000000003', 'f0000003-0003-0003-0003-000000000003', NULL, 70.00, 'GLOBAL', NULL, NULL, '2025-01-01', true), -- Loodgieter
('r0000004-0004-0004-0004-000000000004', 'f0000004-0004-0004-0004-000000000004', NULL, 72.00, 'GLOBAL', NULL, NULL, '2025-01-01', true), -- Elektricien
('r0000005-0005-0005-0005-000000000005', 'f0000005-0005-0005-0005-000000000005', NULL, 62.00, 'GLOBAL', NULL, NULL, '2025-01-01', true), -- Schilder
('r0000006-0006-0006-0006-000000000006', 'f0000006-0006-0006-0006-000000000006', NULL, 64.00, 'GLOBAL', NULL, NULL, '2025-01-01', true), -- Stukadoor
('r0000007-0007-0007-0007-000000000007', 'f0000007-0007-0007-0007-000000000007', NULL, 60.00, 'GLOBAL', NULL, NULL, '2025-01-01', true), -- Voeger
('r0000008-0008-0008-0008-000000000008', 'f0000008-0008-0008-0008-000000000008', NULL, 58.00, 'GLOBAL', NULL, NULL, '2025-01-01', true), -- Grondwerker
('r0000009-0009-0009-0009-000000000009', 'f0000009-0009-0009-0009-000000000009', NULL, 75.00, 'GLOBAL', NULL, NULL, '2025-01-01', true), -- Kraanmachinist
('r0000010-0010-0010-0010-000000000010', 'f0000010-0010-0010-0010-000000000010', NULL, 52.00, 'GLOBAL', NULL, NULL, '2025-01-01', true), -- Hulp

-- Machines
('r0000011-0011-0011-0011-000000000011', NULL, 'm0000001-0001-0001-0001-000000000001', 125.00, 'GLOBAL', NULL, NULL, '2025-01-01', true), -- Torenkraan
('r0000012-0012-0012-0012-000000000012', NULL, 'm0000002-0002-0002-0002-000000000002', 95.00, 'GLOBAL', NULL, NULL, '2025-01-01', true), -- Mobiele Kraan
('r0000013-0013-0013-0013-000000000013', NULL, 'm0000003-0003-0003-0003-000000000003', 150.00, 'GLOBAL', NULL, NULL, '2025-01-01', true), -- Hoogwerker
('r0000014-0014-0014-0014-000000000014', NULL, 'm0000004-0004-0004-0004-000000000004', 180.00, 'GLOBAL', NULL, NULL, '2025-01-01', true), -- Minigraver
('r0000015-0015-0015-0015-000000000015', NULL, 'm0000005-0005-0005-0005-000000000005', 120.00, 'GLOBAL', NULL, NULL, '2025-01-01', true), -- Dumper
('r0000016-0016-0016-0016-000000000016', NULL, 'm0000006-0006-0006-0006-000000000006', 85.00, 'GLOBAL', NULL, NULL, '2025-01-01', true), -- Betonmixer
('r0000017-0017-0017-0017-000000000017', NULL, 'm0000007-0007-0007-0007-000000000007', 200.00, 'GLOBAL', NULL, NULL, '2025-01-01', true), -- Hei-installatie
('r0000018-0018-0018-0018-000000000018', NULL, 'm0000008-0008-0008-0008-000000000008', 75.00, 'GLOBAL', NULL, NULL, '2025-01-01', true)  -- Steiger
ON CONFLICT (id) DO NOTHING;

-- Verificatie
SELECT 'Inserted data summary:' as info;
SELECT 'Clients:' as table_name, COUNT(*) as count FROM public.clients
UNION ALL
SELECT 'Projects:' as table_name, COUNT(*) as count FROM public.projects
UNION ALL
SELECT 'Locations:' as table_name, COUNT(*) as count FROM public.locations
UNION ALL
SELECT 'Functions:' as table_name, COUNT(*) as count FROM public.functions
UNION ALL
SELECT 'Machines:' as table_name, COUNT(*) as count FROM public.machines
UNION ALL
SELECT 'Staff:' as table_name, COUNT(*) as count FROM public.staff
UNION ALL
SELECT 'Rate Cards:' as table_name, COUNT(*) as count FROM public.rate_cards;
