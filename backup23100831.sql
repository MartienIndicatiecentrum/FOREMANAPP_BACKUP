-- ================================================================================
-- VOORMANAPP DATABASE BACKUP
-- Datum: 2025-10-23 08:31
-- Bestand: backup23100831.sql
-- Beschrijving: Complete database backup met schema, RLS policies, master data en transaction data
-- ================================================================================

-- ================================================================================
-- SECTION 1: DATABASE SCHEMA
-- ================================================================================

-- Create clients table
CREATE TABLE IF NOT EXISTS public.clients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    email TEXT,
    address TEXT,
    kvk TEXT,
    billing_email TEXT,
    contact_phone TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create projects table
CREATE TABLE IF NOT EXISTS public.projects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES public.clients(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create locations table
CREATE TABLE IF NOT EXISTS public.locations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    address TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create functions table
CREATE TABLE IF NOT EXISTS public.functions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create machines table
CREATE TABLE IF NOT EXISTS public.machines (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    unit TEXT,
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create staff table
CREATE TABLE IF NOT EXISTS public.staff (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID,
    name TEXT NOT NULL,
    email TEXT UNIQUE,
    hourly_rate DECIMAL(10,2),
    zzp BOOLEAN DEFAULT false,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create timesheets table
CREATE TABLE IF NOT EXISTS public.timesheets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    week_number INTEGER,
    year INTEGER,
    date DATE,
    location_id UUID REFERENCES public.locations(id),
    project_id UUID REFERENCES public.projects(id),
    foreman_id UUID REFERENCES public.staff(id),
    status TEXT DEFAULT 'DRAFT',
    notes TEXT,
    submitted_at TIMESTAMP WITH TIME ZONE,
    approved_at TIMESTAMP WITH TIME ZONE,
    approved_by UUID,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create timesheet_entries table
CREATE TABLE IF NOT EXISTS public.timesheet_entries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    timesheet_id UUID REFERENCES public.timesheets(id) ON DELETE CASCADE,
    staff_id UUID REFERENCES public.staff(id),
    function_id UUID REFERENCES public.functions(id),
    hours_decimal DECIMAL(5,2),
    regular_hours DECIMAL(5,2),
    overtime_hours DECIMAL(5,2),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create weekly_statements table
CREATE TABLE IF NOT EXISTS public.weekly_statements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    week_number INTEGER,
    year INTEGER,
    project_id UUID REFERENCES public.projects(id),
    location_id UUID REFERENCES public.locations(id),
    total_hours DECIMAL(10,2),
    total_cost DECIMAL(10,2),
    status TEXT DEFAULT 'DRAFT',
    notes TEXT,
    week_start DATE,
    week_end DATE,
    total_staff_costs DECIMAL(10,2),
    total_machine_costs DECIMAL(10,2),
    total_costs DECIMAL(10,2),
    btw_percentage DECIMAL(5,2),
    btw_amount DECIMAL(10,2),
    total_including_btw DECIMAL(10,2),
    approved_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create work_orders table
CREATE TABLE IF NOT EXISTS public.work_orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    work_order_number TEXT UNIQUE NOT NULL,
    client_id UUID REFERENCES public.clients(id),
    project_id UUID REFERENCES public.projects(id),
    weekly_statement_id UUID REFERENCES public.weekly_statements(id),
    status TEXT DEFAULT 'DRAFT',
    total_amount DECIMAL(10,2),
    description TEXT,
    sent_at TIMESTAMP WITH TIME ZONE,
    approved_at TIMESTAMP WITH TIME ZONE,
    rejected_at TIMESTAMP WITH TIME ZONE,
    invoice_sent_at TIMESTAMP WITH TIME ZONE,
    invoice_sent_to_email TEXT,
    invoice_number TEXT,
    timesheet_id UUID REFERENCES public.timesheets(id),
    total_costs DECIMAL(10,2),
    total_hours DECIMAL(10,2),
    btw_percentage DECIMAL(5,2),
    btw_amount DECIMAL(10,2),
    total_including_btw DECIMAL(10,2),
    expiry_date DATE,
    verification_code TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create rate_cards table
CREATE TABLE IF NOT EXISTS public.rate_cards (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    function_id UUID REFERENCES public.functions(id),
    machine_id UUID REFERENCES public.machines(id),
    rate DECIMAL(10,2) NOT NULL,
    scope TEXT,
    client_id UUID REFERENCES public.clients(id),
    project_id UUID REFERENCES public.projects(id),
    valid_from DATE DEFAULT CURRENT_DATE,
    valid_until DATE,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create machine_usage table
CREATE TABLE IF NOT EXISTS public.machine_usage (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    timesheet_id UUID REFERENCES public.timesheets(id) ON DELETE CASCADE,
    timesheet_entry_id UUID REFERENCES public.timesheet_entries(id) ON DELETE CASCADE,
    machine_id UUID REFERENCES public.machines(id),
    quantity DECIMAL(10,2),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ================================================================================
-- SECTION 2: ROW LEVEL SECURITY (RLS) POLICIES
-- ================================================================================

-- Enable RLS
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.functions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.machines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.timesheets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.timesheet_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weekly_statements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.work_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rate_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.machine_usage ENABLE ROW LEVEL SECURITY;

-- Create basic RLS policies (allow all for now)
DROP POLICY IF EXISTS "Allow all operations" ON public.clients;
CREATE POLICY "Allow all operations" ON public.clients FOR ALL USING (true);

DROP POLICY IF EXISTS "Allow all operations" ON public.projects;
CREATE POLICY "Allow all operations" ON public.projects FOR ALL USING (true);

DROP POLICY IF EXISTS "Allow all operations" ON public.locations;
CREATE POLICY "Allow all operations" ON public.locations FOR ALL USING (true);

DROP POLICY IF EXISTS "Allow all operations" ON public.functions;
CREATE POLICY "Allow all operations" ON public.functions FOR ALL USING (true);

DROP POLICY IF EXISTS "Allow all operations" ON public.machines;
CREATE POLICY "Allow all operations" ON public.machines FOR ALL USING (true);

DROP POLICY IF EXISTS "Allow all operations" ON public.staff;
CREATE POLICY "Allow all operations" ON public.staff FOR ALL USING (true);

DROP POLICY IF EXISTS "Allow all operations" ON public.timesheets;
CREATE POLICY "Allow all operations" ON public.timesheets FOR ALL USING (true);

DROP POLICY IF EXISTS "Allow all operations" ON public.timesheet_entries;
CREATE POLICY "Allow all operations" ON public.timesheet_entries FOR ALL USING (true);

DROP POLICY IF EXISTS "Allow all operations" ON public.weekly_statements;
CREATE POLICY "Allow all operations" ON public.weekly_statements FOR ALL USING (true);

DROP POLICY IF EXISTS "Allow all operations" ON public.work_orders;
CREATE POLICY "Allow all operations" ON public.work_orders FOR ALL USING (true);

DROP POLICY IF EXISTS "Allow all operations" ON public.rate_cards;
CREATE POLICY "Allow all operations" ON public.rate_cards FOR ALL USING (true);

DROP POLICY IF EXISTS "Allow all operations" ON public.machine_usage;
CREATE POLICY "Allow all operations" ON public.machine_usage FOR ALL USING (true);

-- ================================================================================
-- SECTION 3: MASTER DATA
-- ================================================================================

-- ========================================
-- 3.1 CLIENTS (Klanten)
-- ========================================

INSERT INTO public.clients (id, name, email, address, kvk, billing_email, contact_phone, is_active) VALUES
('11111111-1111-1111-1111-111111111111', 'Gemeente Amsterdam', 'info@amsterdam.nl', 'Amstel 1, 1011 PN Amsterdam', '34366966', 'facturen@amsterdam.nl', '020-5551000', true),
('22222222-2222-2222-2222-222222222222', 'Woningbouwvereniging De Alliantie', 'contact@de-alliantie.nl', 'Postbus 32, 1000 AA Amsterdam', '33292514', 'administratie@de-alliantie.nl', '020-5552000', true),
('33333333-3333-3333-3333-333333333333', 'BAM Utiliteitsbouw', 'info@bam.nl', 'Runnenburg 9, 3981 AZ Bunnik', '56420358', 'projecten@bam.nl', '030-6593939', true),
('44444444-4444-4444-4444-444444444444', 'Schiphol Group', 'aanbesteding@schiphol.nl', 'Evert van de Beekstraat 202, 1118 CP Schiphol', '14015849', 'inkoop@schiphol.nl', '020-6014050', true),
('55555555-5555-5555-5555-555555555555', 'ProRail', 'projecten@prorail.nl', 'Moreelsepark 3, 3511 EP Utrecht', '30124356', 'financien@prorail.nl', '030-2357000', true)
ON CONFLICT (id) DO NOTHING;

-- ========================================
-- 3.2 PROJECTS (Projecten)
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
-- 3.3 LOCATIONS (Locaties)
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
-- 3.4 FUNCTIONS (Functie codes)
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
-- 3.5 MACHINES (Machines/Equipment)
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
-- 3.6 STAFF (Personeel)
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
-- 3.7 RATE CARDS (Tarieven)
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

-- ================================================================================
-- SECTION 4: TRANSACTION DATA
-- ================================================================================

-- ========================================
-- 4.1 TIMESHEETS
-- ========================================

INSERT INTO public.timesheets (id, week_number, year, date, location_id, project_id, foreman_id, status, notes, submitted_at, approved_at, approved_by, created_at, updated_at) VALUES
  ('1ee49046-f9ce-4491-a609-eb645a326a42', 43, 2025, '2025-10-22', 'e1e1e1e1-e1e1-e1e1-e1e1-e1e1e1e1e1e1', NULL, 's0000001-0001-0001-0001-000000000001', 'APPROVED', '', '2025-10-22T14:53:34.944+00:00', '2025-10-22T14:53:36.861+00:00', NULL, '2025-10-22T14:53:34.957695+00:00', '2025-10-22T14:53:34.957695+00:00'),
  ('2c3dd656-22f5-45f3-ac27-67582192f5c7', 42, 2025, '2025-10-19', 'e1e1e1e1-e1e1-e1e1-e1e1-e1e1e1e1e1e1', NULL, 's0000001-0001-0001-0001-000000000001', 'APPROVED', '', '2025-10-22T15:00:26.16+00:00', '2025-10-22T15:00:28.023+00:00', NULL, '2025-10-22T15:00:26.167598+00:00', '2025-10-22T15:00:26.167598+00:00')
ON CONFLICT (id) DO NOTHING;

-- ========================================
-- 4.2 TIMESHEET_ENTRIES
-- ========================================

INSERT INTO public.timesheet_entries (id, timesheet_id, staff_id, function_id, hours_decimal, regular_hours, overtime_hours, notes, created_at, updated_at) VALUES
  ('c584f45e-0317-4000-a3ec-af51a922a353', '1ee49046-f9ce-4491-a609-eb645a326a42', 's0000001-0001-0001-0001-000000000001', 'f0000001-0001-0001-0001-000000000001', 0, 8, 0, '', '2025-10-22T14:53:35.059682+00:00', '2025-10-22T14:53:35.059682+00:00'),
  ('a08658bc-ed81-4ce5-8472-dae0dce0404b', '2c3dd656-22f5-45f3-ac27-67582192f5c7', 's0000001-0001-0001-0001-000000000001', 'f0000002-0002-0002-0002-000000000002', 0, 8, 0, '', '2025-10-22T15:00:26.207821+00:00', '2025-10-22T15:00:26.207821+00:00')
ON CONFLICT (id) DO NOTHING;

-- ========================================
-- 4.3 WEEKLY_STATEMENTS
-- ========================================

INSERT INTO public.weekly_statements (id, week_number, year, project_id, location_id, total_hours, total_cost, status, notes, created_at, updated_at) VALUES
  ('3ab8a807-259f-4e3f-a9a3-0035be4d22e5', 43, 2025, 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'e1e1e1e1-e1e1-e1e1-e1e1-e1e1e1e1e1e1', 8, 360, 'APPROVED', NULL, '2025-10-22T14:53:36.923506+00:00', '2025-10-22T14:53:36.923506+00:00'),
  ('661fe12c-5ba1-41f8-af26-4c58cc8dd947', 42, 2025, 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'e1e1e1e1-e1e1-e1e1-e1e1-e1e1e1e1e1e1', 8, 360, 'APPROVED', NULL, '2025-10-22T15:00:28.058616+00:00', '2025-10-22T15:00:28.058616+00:00')
ON CONFLICT (id) DO NOTHING;

-- ========================================
-- 4.4 WORK_ORDERS
-- ========================================

INSERT INTO public.work_orders (id, work_order_number, client_id, project_id, weekly_statement_id, status, total_amount, description, sent_at, approved_at, rejected_at, invoice_sent_at, invoice_sent_to_email, invoice_number, created_at, updated_at, timesheet_id, total_costs, total_hours, btw_percentage, btw_amount, total_including_btw, expiry_date) VALUES
  ('0a9f7024-2ea4-4225-a85c-f522158cba08', 'WO-2025-0001', '33333333-3333-3333-3333-333333333333', 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', '3ab8a807-259f-4e3f-a9a3-0035be4d22e5', 'SENT', 360, NULL, '2025-10-22T14:53:45.869+00:00', NULL, NULL, NULL, NULL, NULL, '2025-10-22T14:53:36.961152+00:00', '2025-10-22T14:53:36.961152+00:00', NULL, 0, 0, 21, 0, 0, '2025-10-29'),
  ('660dde2a-9e58-4d18-9663-86f21fa448cf', 'WO-2025-0004', '33333333-3333-3333-3333-333333333333', NULL, NULL, 'SENT', NULL, NULL, '2025-10-22T14:59:13.059+00:00', NULL, NULL, NULL, NULL, NULL, '2025-10-22T14:56:22.192552+00:00', '2025-10-22T14:56:22.192552+00:00', '1ee49046-f9ce-4491-a609-eb645a326a42', 800, 16, 21, 168, 968, '2025-12-31'),
  ('4ca053c3-d702-4881-9a3c-2bfc1b9627aa', 'WO-2025-0002', '33333333-3333-3333-3333-333333333333', 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', '661fe12c-5ba1-41f8-af26-4c58cc8dd947', 'SENT', 360, NULL, '2025-10-22T15:01:14.588+00:00', NULL, NULL, NULL, NULL, NULL, '2025-10-22T15:00:28.086193+00:00', '2025-10-22T15:00:28.086193+00:00', NULL, 0, 0, 21, 0, 0, '2025-10-29'),
  ('5d9403e5-c0b9-4592-b10f-8eae51703db4', 'WO-2025-0005', '33333333-3333-3333-3333-333333333333', NULL, NULL, 'APPROVED', NULL, NULL, '2025-10-22T15:11:10.138+00:00', '2025-10-22T15:11:10.139+00:00', NULL, NULL, NULL, NULL, '2025-10-22T15:11:10.167553+00:00', '2025-10-22T15:11:10.167553+00:00', NULL, 1200, 24, 21, 252, 1452, '2025-12-31')
ON CONFLICT (id) DO NOTHING;

-- ================================================================================
-- SECTION 5: DATA VERIFICATION
-- ================================================================================

-- Verificatie query om te controleren hoeveel records zijn toegevoegd
SELECT 'Data verification results:' as info;

SELECT
    'Clients' as table_name,
    COUNT(*) as record_count
FROM public.clients
UNION ALL
SELECT
    'Projects' as table_name,
    COUNT(*) as record_count
FROM public.projects
UNION ALL
SELECT
    'Locations' as table_name,
    COUNT(*) as record_count
FROM public.locations
UNION ALL
SELECT
    'Functions' as table_name,
    COUNT(*) as record_count
FROM public.functions
UNION ALL
SELECT
    'Machines' as table_name,
    COUNT(*) as record_count
FROM public.machines
UNION ALL
SELECT
    'Staff' as table_name,
    COUNT(*) as record_count
FROM public.staff
UNION ALL
SELECT
    'Rate Cards' as table_name,
    COUNT(*) as record_count
FROM public.rate_cards
UNION ALL
SELECT
    'Timesheets' as table_name,
    COUNT(*) as record_count
FROM public.timesheets
UNION ALL
SELECT
    'Timesheet Entries' as table_name,
    COUNT(*) as record_count
FROM public.timesheet_entries
UNION ALL
SELECT
    'Weekly Statements' as table_name,
    COUNT(*) as record_count
FROM public.weekly_statements
UNION ALL
SELECT
    'Work Orders' as table_name,
    COUNT(*) as record_count
FROM public.work_orders
ORDER BY table_name;

-- ================================================================================
-- END OF BACKUP
-- ================================================================================
