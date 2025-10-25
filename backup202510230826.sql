-- ========================================
-- BACKUP SEED DATA - backup202510230826
-- Complete database structure and mock data
-- Created: 2025-01-23 08:26
-- ========================================

-- Create all tables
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

-- Create rates table
CREATE TABLE IF NOT EXISTS public.rates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    staff_id UUID REFERENCES public.staff(id),
    function_id UUID REFERENCES public.functions(id),
    hourly_rate DECIMAL(10,2) NOT NULL,
    effective_date DATE DEFAULT CURRENT_DATE,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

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
ALTER TABLE public.rates ENABLE ROW LEVEL SECURITY;

-- Create basic RLS policies (allow all for now)
CREATE POLICY "Allow all operations" ON public.clients FOR ALL USING (true);
CREATE POLICY "Allow all operations" ON public.projects FOR ALL USING (true);
CREATE POLICY "Allow all operations" ON public.locations FOR ALL USING (true);
CREATE POLICY "Allow all operations" ON public.functions FOR ALL USING (true);
CREATE POLICY "Allow all operations" ON public.machines FOR ALL USING (true);
CREATE POLICY "Allow all operations" ON public.staff FOR ALL USING (true);
CREATE POLICY "Allow all operations" ON public.timesheets FOR ALL USING (true);
CREATE POLICY "Allow all operations" ON public.timesheet_entries FOR ALL USING (true);
CREATE POLICY "Allow all operations" ON public.weekly_statements FOR ALL USING (true);
CREATE POLICY "Allow all operations" ON public.work_orders FOR ALL USING (true);
CREATE POLICY "Allow all operations" ON public.rates FOR ALL USING (true);

-- ========================================
-- MOCK DATA INSERTION
-- ========================================

-- Insert clients
INSERT INTO public.clients (id, name, email, address, kvk, billing_email, contact_phone, is_active) VALUES
('b1111111-1111-1111-1111-111111111111', 'Bouwbedrijf Jansen B.V.', 'info@jansen.nl', 'Industrieweg 42, 1234 AB Amsterdam', '12345678', 'facturen@jansen.nl', '+31201234567', true),
('b2222222-2222-2222-2222-222222222222', 'Gemeente Rotterdam', 'contact@rotterdam.nl', 'Coolsingel 40, 3011 AD Rotterdam', '87654321', 'crediteuren@rotterdam.nl', '+31102345678', true),
('b3333333-3333-3333-3333-333333333333', 'Vastgoed Partners', 'office@vastgoedpartners.nl', 'Keizersgracht 100, 1015 CV Amsterdam', '11223344', 'administratie@vastgoedpartners.nl', '+31203456789', true);

-- Insert projects
INSERT INTO public.projects (id, client_id, name, description, is_active) VALUES
('d1111111-1111-1111-1111-111111111111', 'b1111111-1111-1111-1111-111111111111', 'Nieuwbouw Kantoor Noord', 'Nieuwbouw kantoorpand 4 verdiepingen', true),
('d2222222-2222-2222-2222-222222222222', 'b2222222-2222-2222-2222-222222222222', 'Renovatie Erasmusbrug', 'Renovatie en onderhoud Erasmusbrug', true),
('d3333333-3333-3333-3333-333333333333', 'b3333333-3333-3333-3333-333333333333', 'Appartementencomplex Zuid', 'Bouw 50 appartementen met parkeergarage', true),
('d4444444-4444-4444-4444-444444444444', 'b1111111-1111-1111-1111-111111111111', 'Bedrijfshal Westpoort', 'Nieuwbouw bedrijfshal 2000m2', true);

-- Insert locations
INSERT INTO public.locations (id, project_id, name, address, is_active) VALUES
('e1111111-1111-1111-1111-111111111111', 'd1111111-1111-1111-1111-111111111111', 'Bouwplaats Verdieping 1', 'Industrieweg 42, Amsterdam', true),
('e2222222-2222-2222-2222-222222222222', 'd2222222-2222-2222-2222-222222222222', 'Erasmusbrug Zuid', 'Erasmusbrug, Rotterdam', true),
('e3333333-3333-3333-3333-333333333333', 'd3333333-3333-3333-3333-333333333333', 'Bouwterrein Blok A', 'Amstelveenseweg 500, Amsterdam', true),
('e4444444-4444-4444-4444-444444444444', 'd4444444-4444-4444-4444-444444444444', 'Bedrijventerrein Westpoort', 'Westhavenweg 10, Amsterdam', true);

-- Insert functions
INSERT INTO public.functions (id, code, name, description, is_active) VALUES
('11111111-1111-1111-1111-111111111111', 'TIMMERMAN', 'Timmerman', 'Houtbewerking en timmerwerk', true),
('12222222-2222-2222-2222-222222222222', 'METSELAAR', 'Metselaar', 'Metselwerk en voegwerk', true),
('13333333-3333-3333-3333-333333333333', 'STRATENMAKER', 'Stratenmaker', 'Bestrating en tegelwerk', true),
('14444444-4444-4444-4444-444444444444', 'SCHILDER', 'Schilder', 'Schilderwerk binnen en buiten', true),
('15555555-5555-5555-5555-555555555555', 'LOODGIETER', 'Loodgieter', 'Sanitair en leidingwerk', true),
('16666666-6666-6666-6666-666666666666', 'ELECTRICIEN', 'Electriciën', 'Elektrische installaties', true),
('17777777-7777-7777-7777-777777777777', 'STUKADOOR', 'Stukadoor', 'Pleisterwerk en afwerking', true),
('18888888-8888-8888-8888-888888888888', 'KRAANMACHINIST', 'Kraanmachinist', 'Bediening hijskraan', true);

-- Insert machines
INSERT INTO public.machines (id, name, unit, description, is_active) VALUES
('21111111-1111-1111-1111-111111111111', 'Hijskraan 20 ton', 'HOUR', 'Mobiele torenkraan 20 ton hefvermogen', true),
('22222222-2222-2222-2222-222222222222', 'Minigraver 1.5 ton', 'HOUR', 'Compacte minigraver voor graafwerk', true),
('23333333-3333-3333-3333-333333333333', 'Betonmixer 500L', 'HOUR', 'Mobiele betonmixer 500 liter', true),
('24444444-4444-4444-4444-444444444444', 'Steiger pakket 100m2', 'DAY', 'Aluminium steigerpakket 100m2', true),
('25555555-5555-5555-5555-555555555555', 'Hoogwerker 12m', 'HOUR', 'Schaarhoogwerker 12 meter werkhoogte', true);

-- Insert staff
INSERT INTO public.staff (id, user_id, name, email, hourly_rate, zzp, is_active) VALUES
('a1111111-1111-1111-1111-111111111111', null, 'Jan de Vries', 'jan.devries@voormanapp.demo', 45.00, false, true),
('a2222222-2222-2222-2222-222222222222', null, 'Peter Bakker', 'peter.bakker@voormanapp.demo', 42.50, false, true),
('a3333333-3333-3333-3333-333333333333', null, 'Mohammed Ali', 'mohammed.ali@voormanapp.demo', 48.00, false, true),
('a4444444-4444-4444-4444-444444444444', null, 'Kees Jansen', 'kees.jansen@voormanapp.demo', 55.00, true, true),
('a5555555-5555-5555-5555-555555555555', null, 'Anna van Dijk', 'anna.vandijk@voormanapp.demo', 50.00, true, true),
('a6666666-6666-6666-6666-666666666666', null, 'Tom Hendriks', 'tom.hendriks@voormanapp.demo', 43.00, false, true),
('a7777777-7777-7777-7777-777777777777', null, 'Lisa Vermeulen', 'lisa.vermeulen@voormanapp.demo', 47.50, false, true);

-- Insert rates
INSERT INTO public.rates (id, staff_id, function_id, hourly_rate, is_active) VALUES
('f1111111-1111-1111-1111-111111111111', 'a1111111-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 45.00, true),
('f2222222-2222-2222-2222-222222222222', 'a2222222-2222-2222-2222-222222222222', '12222222-2222-2222-2222-222222222222', 42.50, true),
('f3333333-3333-3333-3333-333333333333', 'a3333333-3333-3333-3333-333333333333', '13333333-3333-3333-3333-333333333333', 48.00, true),
('f4444444-4444-4444-4444-444444444444', 'a4444444-4444-4444-4444-444444444444', '14444444-4444-4444-4444-444444444444', 55.00, true),
('f5555555-5555-5555-5555-555555555555', 'a5555555-5555-5555-5555-555555555555', '15555555-5555-5555-5555-555555555555', 50.00, true),
('f6666666-6666-6666-6666-666666666666', 'a6666666-6666-6666-6666-666666666666', '16666666-6666-6666-6666-666666666666', 43.00, true),
('f7777777-7777-7777-7777-777777777777', 'a7777777-7777-7777-7777-777777777777', '17777777-7777-7777-7777-777777777777', 47.50, true);

-- ========================================
-- BACKUP COMPLETE
-- Total: 9 tables, 3 clients, 4 projects, 4 locations, 8 functions, 5 machines, 7 staff, 7 rates
-- ========================================
