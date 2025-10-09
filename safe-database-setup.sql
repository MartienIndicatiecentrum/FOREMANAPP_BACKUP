-- ============================================================================
-- VEILIGE DATABASE SETUP - Skipt bestaande objecten
-- ============================================================================
--
-- INSTRUCTIES:
-- 1. Ga naar je Supabase Dashboard
-- 2. Klik op 'SQL Editor' in het linkermenu
-- 3. Kopieer deze HELE file en plak in de SQL Editor
-- 4. Klik 'Run' (of druk Ctrl+Enter)
-- 5. Wacht tot het klaar is (kan 10-30 seconden duren)
--
-- VEILIG: Dit script skipt automatisch bestaande objecten
-- ============================================================================

-- Create ENUM types (skip if already exists)
DO $$ BEGIN
    CREATE TYPE public.app_role AS ENUM ('ADMIN', 'OFFICE', 'FOREMAN', 'CLIENT');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE public.function_code AS ENUM ('VOORMAN', 'MACHINIST', 'GRONDWERKER', 'STRATENMAKER');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE public.machine_unit AS ENUM ('HOUR', 'DAY');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE public.rate_scope AS ENUM ('GLOBAL', 'CLIENT', 'PROJECT');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE public.timesheet_status AS ENUM ('DRAFT', 'SUBMITTED', 'LOCKED');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE public.day_of_week AS ENUM ('MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Clients table (create if not exists)
CREATE TABLE IF NOT EXISTS public.clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  kvk TEXT,
  billing_email TEXT,
  contact_phone TEXT,
  address TEXT,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Projects table
CREATE TABLE IF NOT EXISTS public.projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID REFERENCES public.clients(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  code TEXT UNIQUE NOT NULL,
  description TEXT,
  start_date DATE,
  end_date DATE,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Locations table
CREATE TABLE IF NOT EXISTS public.locations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  address TEXT,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Staff table
CREATE TABLE IF NOT EXISTS public.staff (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  employee_number TEXT UNIQUE,
  is_zzp BOOLEAN DEFAULT false,
  zzp_company_name TEXT,
  zzp_kvk TEXT,
  zzp_btw TEXT,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Functions table
CREATE TABLE IF NOT EXISTS public.functions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code public.function_code NOT NULL UNIQUE,
  label TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Machines table
CREATE TABLE IF NOT EXISTS public.machines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  code TEXT UNIQUE,
  unit public.machine_unit NOT NULL,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Rate cards table
CREATE TABLE IF NOT EXISTS public.rate_cards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scope public.rate_scope NOT NULL,
  client_id UUID REFERENCES public.clients(id) ON DELETE CASCADE,
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
  function_id UUID REFERENCES public.functions(id) ON DELETE CASCADE,
  machine_id UUID REFERENCES public.machines(id) ON DELETE CASCADE,
  hourly_rate DECIMAL(10,2),
  daily_rate DECIMAL(10,2),
  valid_from DATE DEFAULT CURRENT_DATE,
  valid_until DATE,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  CHECK ((function_id IS NOT NULL AND machine_id IS NULL) OR (function_id IS NULL AND machine_id IS NOT NULL)),
  CHECK ((scope = 'GLOBAL' AND client_id IS NULL AND project_id IS NULL) OR
         (scope = 'CLIENT' AND client_id IS NOT NULL AND project_id IS NULL) OR
         (scope = 'PROJECT' AND client_id IS NOT NULL AND project_id IS NOT NULL))
);

-- Timesheets table
CREATE TABLE IF NOT EXISTS public.timesheets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  date DATE NOT NULL,
  location_id UUID REFERENCES public.locations(id) ON DELETE CASCADE NOT NULL,
  foreman_id UUID REFERENCES auth.users(id) NOT NULL,
  status public.timesheet_status DEFAULT 'DRAFT',
  notes TEXT,
  submitted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(date, location_id)
);

-- Timesheet entries table
CREATE TABLE IF NOT EXISTS public.timesheet_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  timesheet_id UUID REFERENCES public.timesheets(id) ON DELETE CASCADE NOT NULL,
  staff_id UUID REFERENCES public.staff(id) NOT NULL,
  function_id UUID REFERENCES public.functions(id) NOT NULL,
  hours_decimal DECIMAL(5,2) NOT NULL CHECK (hours_decimal >= 0 AND hours_decimal <= 24),
  break_minutes INTEGER DEFAULT 0 CHECK (break_minutes >= 0),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Add overtime columns to timesheet_entries (skip if already exists)
DO $$ BEGIN
    ALTER TABLE public.timesheet_entries
    ADD COLUMN overtime_enabled BOOLEAN DEFAULT false;
EXCEPTION
    WHEN duplicate_column THEN null;
END $$;

DO $$ BEGIN
    ALTER TABLE public.timesheet_entries
    ADD COLUMN overtime_day public.day_of_week;
EXCEPTION
    WHEN duplicate_column THEN null;
END $$;

DO $$ BEGIN
    ALTER TABLE public.timesheet_entries
    ADD COLUMN overtime_hours DECIMAL(5,2) CHECK (overtime_hours IS NULL OR (overtime_hours >= 0 AND overtime_hours <= 24));
EXCEPTION
    WHEN duplicate_column THEN null;
END $$;

-- Machine usage table
CREATE TABLE IF NOT EXISTS public.machine_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  timesheet_id UUID REFERENCES public.timesheets(id) ON DELETE CASCADE NOT NULL,
  machine_id UUID REFERENCES public.machines(id) NOT NULL,
  qty_hours DECIMAL(5,2) DEFAULT 0,
  qty_days DECIMAL(5,2) DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- User roles table
CREATE TABLE IF NOT EXISTS public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  role public.app_role NOT NULL DEFAULT 'FOREMAN',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Weekly statements table
CREATE TABLE IF NOT EXISTS public.weekly_statements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  week_number INTEGER NOT NULL,
  year INTEGER NOT NULL,
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE NOT NULL,
  status TEXT DEFAULT 'DRAFT',
  created_by UUID REFERENCES auth.users(id) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(week_number, year, project_id)
);

-- ZZP invoices table
CREATE TABLE IF NOT EXISTS public.zzp_invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id UUID REFERENCES public.staff(id) ON DELETE CASCADE NOT NULL,
  invoice_number TEXT UNIQUE NOT NULL,
  invoice_date DATE NOT NULL,
  week_number INTEGER NOT NULL,
  year INTEGER NOT NULL,
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE NOT NULL,
  total_amount DECIMAL(10,2) NOT NULL,
  btw_amount DECIMAL(10,2) DEFAULT 0,
  status TEXT DEFAULT 'DRAFT',
  pdf_url TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.functions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.machines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rate_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.timesheets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.timesheet_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.machine_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weekly_statements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.zzp_invoices ENABLE ROW LEVEL SECURITY;

-- Create helper function for role checking
CREATE OR REPLACE FUNCTION public.has_role(user_id UUID, required_role public.app_role)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = $1
    AND user_roles.role = $2
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create basic RLS policies (skip if already exists)
DO $$ BEGIN
    CREATE POLICY "Enable read for authenticated users" ON public.clients FOR SELECT TO authenticated USING (true);
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE POLICY "Enable read for authenticated users" ON public.projects FOR SELECT TO authenticated USING (true);
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE POLICY "Enable read for authenticated users" ON public.locations FOR SELECT TO authenticated USING (true);
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE POLICY "Enable read for authenticated users" ON public.staff FOR SELECT TO authenticated USING (true);
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE POLICY "Enable read for authenticated users" ON public.functions FOR SELECT TO authenticated USING (true);
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE POLICY "Enable read for authenticated users" ON public.machines FOR SELECT TO authenticated USING (true);
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE POLICY "Enable read for authenticated users" ON public.rate_cards FOR SELECT TO authenticated USING (true);
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Timesheets policies
DO $$ BEGIN
    CREATE POLICY "Enable read for authenticated users" ON public.timesheets FOR SELECT TO authenticated USING (true);
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE POLICY "Enable insert for foreman" ON public.timesheets FOR INSERT TO authenticated
      WITH CHECK (public.has_role(auth.uid(), 'FOREMAN') OR public.has_role(auth.uid(), 'OFFICE') OR public.has_role(auth.uid(), 'ADMIN'));
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE POLICY "Enable update for foreman" ON public.timesheets FOR UPDATE TO authenticated
      USING (public.has_role(auth.uid(), 'FOREMAN') OR public.has_role(auth.uid(), 'OFFICE') OR public.has_role(auth.uid(), 'ADMIN'));
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Timesheet entries policies
DO $$ BEGIN
    CREATE POLICY "Enable read for authenticated users" ON public.timesheet_entries FOR SELECT TO authenticated USING (true);
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE POLICY "Enable insert for foreman" ON public.timesheet_entries FOR INSERT TO authenticated
      WITH CHECK (public.has_role(auth.uid(), 'FOREMAN') OR public.has_role(auth.uid(), 'OFFICE') OR public.has_role(auth.uid(), 'ADMIN'));
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE POLICY "Enable update for foreman" ON public.timesheet_entries FOR UPDATE TO authenticated
      USING (public.has_role(auth.uid(), 'FOREMAN') OR public.has_role(auth.uid(), 'OFFICE') OR public.has_role(auth.uid(), 'ADMIN'));
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE POLICY "Enable delete for foreman" ON public.timesheet_entries FOR DELETE TO authenticated
      USING (public.has_role(auth.uid(), 'FOREMAN') OR public.has_role(auth.uid(), 'OFFICE') OR public.has_role(auth.uid(), 'ADMIN'));
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Machine usage policies
DO $$ BEGIN
    CREATE POLICY "Enable read for authenticated users" ON public.machine_usage FOR SELECT TO authenticated USING (true);
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE POLICY "Enable insert for foreman" ON public.machine_usage FOR INSERT TO authenticated
      WITH CHECK (public.has_role(auth.uid(), 'FOREMAN') OR public.has_role(auth.uid(), 'OFFICE') OR public.has_role(auth.uid(), 'ADMIN'));
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE POLICY "Enable update for foreman" ON public.machine_usage FOR UPDATE TO authenticated
      USING (public.has_role(auth.uid(), 'FOREMAN') OR public.has_role(auth.uid(), 'OFFICE') OR public.has_role(auth.uid(), 'ADMIN'));
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE POLICY "Enable delete for foreman" ON public.machine_usage FOR DELETE TO authenticated
      USING (public.has_role(auth.uid(), 'FOREMAN') OR public.has_role(auth.uid(), 'OFFICE') OR public.has_role(auth.uid(), 'ADMIN'));
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- User roles policies
DO $$ BEGIN
    CREATE POLICY "Users can read own role" ON public.user_roles FOR SELECT TO authenticated USING (user_id = auth.uid());
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE POLICY "Admins manage roles" ON public.user_roles FOR ALL TO authenticated
      USING (public.has_role(auth.uid(), 'ADMIN'));
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Create trigger to auto-assign default role
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'FOREMAN')
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop trigger if exists and recreate
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Insert default functions if they don't exist
INSERT INTO public.functions (code, label, description) VALUES
  ('VOORMAN', 'Voorman', 'Projectleider en supervisor'),
  ('MACHINIST', 'Machinist', 'Machine operator'),
  ('GRONDWERKER', 'Grondwerker', 'Algemeen grondwerk'),
  ('STRATENMAKER', 'Stratenmaker', 'Bestrating specialist')
ON CONFLICT (code) DO NOTHING;

-- Insert mock medewerkers (staff) - skip if already exists by employee_number
-- Regular employees
INSERT INTO public.staff (full_name, email, phone, employee_number, is_zzp, active) VALUES
  ('Jan de Vries', 'jan.devries@example.com', '06-12345678', 'EMP001', false, true),
  ('Piet Jansen', 'piet.jansen@example.com', '06-23456789', 'EMP002', false, true),
  ('Klaas van der Berg', 'klaas.vandenberg@example.com', '06-34567890', 'EMP003', false, true),
  ('Henk Bakker', 'henk.bakker@example.com', '06-45678901', 'EMP004', false, true),
  ('Willem Visser', 'willem.visser@example.com', '06-56789012', 'EMP005', false, true),
  ('Dirk Smit', 'dirk.smit@example.com', '06-67890123', 'EMP006', false, true),
  ('Joris de Boer', 'joris.deboer@example.com', '06-78901234', 'EMP007', false, true),
  ('Maarten Mulder', 'maarten.mulder@example.com', '06-89012345', 'EMP008', false, true)
ON CONFLICT (employee_number) DO NOTHING;

-- ZZP employees
INSERT INTO public.staff (full_name, email, phone, employee_number, is_zzp, zzp_company_name, zzp_kvk, zzp_btw, active) VALUES
  ('Marco de Groot', 'marco@degrootgrondwerk.nl', '06-11223344', 'ZZP001', true, 'De Groot Grondwerk', '12345678', 'NL001234567B01', true),
  ('Rick van Dijk', 'rick@vandijkmachines.nl', '06-22334455', 'ZZP002', true, 'Van Dijk Machines', '23456789', 'NL002345678B01', true),
  ('Tim Vermeulen', 'tim@vermeulenwerk.nl', '06-33445566', 'ZZP003', true, 'Vermeulen Grondwerk', '34567890', 'NL003456789B01', true),
  ('Bob Peters', 'bob@petersbouw.nl', '06-44556677', 'ZZP004', true, 'Peters Bouw & Grondwerk', '45678901', 'NL004567890B01', true),
  ('Stefan Meijer', 'stefan@meijermachinist.nl', '06-55667788', 'ZZP005', true, 'Meijer Machinist Services', '56789012', 'NL005678901B01', true)
ON CONFLICT (employee_number) DO NOTHING;

-- Verify the migration
SELECT
  'Database setup complete!' as status,
  COUNT(*) as total_tables
FROM information_schema.tables
WHERE table_schema = 'public';

-- Verify overtime columns
SELECT
  column_name,
  data_type,
  CASE WHEN is_nullable = 'YES' THEN 'NULL' ELSE 'NOT NULL' END as nullable
FROM information_schema.columns
WHERE table_name = 'timesheet_entries'
  AND column_name IN ('overtime_enabled', 'overtime_day', 'overtime_hours')
ORDER BY column_name;
