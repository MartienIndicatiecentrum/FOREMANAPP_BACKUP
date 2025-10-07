-- Create ENUM types
CREATE TYPE public.app_role AS ENUM ('ADMIN', 'OFFICE', 'FOREMAN', 'CLIENT');
CREATE TYPE public.function_code AS ENUM ('VOORMAN', 'MACHINIST', 'GRONDWERKER', 'STRATENMAKER');
CREATE TYPE public.machine_unit AS ENUM ('HOUR', 'DAY');
CREATE TYPE public.rate_scope AS ENUM ('GLOBAL', 'CLIENT', 'PROJECT');
CREATE TYPE public.timesheet_status AS ENUM ('DRAFT', 'SUBMITTED', 'LOCKED');

-- Clients table
CREATE TABLE public.clients (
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
CREATE TABLE public.projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID REFERENCES public.clients(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  code TEXT UNIQUE NOT NULL,
  description TEXT,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Locations table
CREATE TABLE public.locations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  address TEXT,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- User roles table
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role public.app_role NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, role)
);

-- Profiles table
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Staff table (employees including zzp)
CREATE TABLE public.staff (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  external BOOLEAN DEFAULT false,
  kvk TEXT,
  iban TEXT,
  vendor_name TEXT,
  full_name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Functions table
CREATE TABLE public.functions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code public.function_code UNIQUE NOT NULL,
  label TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Machines table
CREATE TABLE public.machines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  unit public.machine_unit NOT NULL DEFAULT 'HOUR',
  license_plate TEXT,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Rate cards table
CREATE TABLE public.rate_cards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scope public.rate_scope NOT NULL DEFAULT 'GLOBAL',
  scope_id UUID,
  function_id UUID REFERENCES public.functions(id) ON DELETE CASCADE,
  machine_id UUID REFERENCES public.machines(id) ON DELETE CASCADE,
  rate_hour DECIMAL(10,2),
  rate_day DECIMAL(10,2),
  currency TEXT DEFAULT 'EUR',
  valid_from DATE DEFAULT CURRENT_DATE,
  valid_until DATE,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  CONSTRAINT rate_cards_scope_check CHECK (
    (scope = 'GLOBAL' AND scope_id IS NULL) OR
    (scope IN ('CLIENT', 'PROJECT') AND scope_id IS NOT NULL)
  ),
  CONSTRAINT rate_cards_resource_check CHECK (
    (function_id IS NOT NULL AND machine_id IS NULL) OR
    (function_id IS NULL AND machine_id IS NOT NULL)
  )
);

-- Timesheets table
CREATE TABLE public.timesheets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  date DATE NOT NULL,
  location_id UUID REFERENCES public.locations(id) ON DELETE CASCADE NOT NULL,
  foreman_id UUID REFERENCES auth.users(id) ON DELETE SET NULL NOT NULL,
  status public.timesheet_status DEFAULT 'DRAFT',
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  submitted_at TIMESTAMPTZ,
  UNIQUE(date, location_id)
);

-- Timesheet entries table
CREATE TABLE public.timesheet_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  timesheet_id UUID REFERENCES public.timesheets(id) ON DELETE CASCADE NOT NULL,
  staff_id UUID REFERENCES public.staff(id) ON DELETE CASCADE NOT NULL,
  function_id UUID REFERENCES public.functions(id) ON DELETE SET NULL NOT NULL,
  hours_decimal DECIMAL(5,2) NOT NULL CHECK (hours_decimal >= 0 AND hours_decimal <= 24),
  break_minutes INTEGER DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Machine usage table
CREATE TABLE public.machine_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  timesheet_id UUID REFERENCES public.timesheets(id) ON DELETE CASCADE NOT NULL,
  machine_id UUID REFERENCES public.machines(id) ON DELETE CASCADE NOT NULL,
  qty_hours DECIMAL(5,2),
  qty_days DECIMAL(5,2),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.functions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.machines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rate_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.timesheets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.timesheet_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.machine_usage ENABLE ROW LEVEL SECURITY;

-- Create security definer function to check roles
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

-- Create function to get user roles
CREATE OR REPLACE FUNCTION public.get_user_roles(_user_id UUID)
RETURNS SETOF public.app_role
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.user_roles WHERE user_id = _user_id
$$;

-- RLS Policies for clients (ADMIN and OFFICE can manage, FOREMAN read-only)
CREATE POLICY "Admin and Office can manage clients"
ON public.clients FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'ADMIN') OR public.has_role(auth.uid(), 'OFFICE'))
WITH CHECK (public.has_role(auth.uid(), 'ADMIN') OR public.has_role(auth.uid(), 'OFFICE'));

CREATE POLICY "Foreman can view clients"
ON public.clients FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'FOREMAN'));

-- RLS Policies for projects
CREATE POLICY "Admin and Office can manage projects"
ON public.projects FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'ADMIN') OR public.has_role(auth.uid(), 'OFFICE'))
WITH CHECK (public.has_role(auth.uid(), 'ADMIN') OR public.has_role(auth.uid(), 'OFFICE'));

CREATE POLICY "Foreman can view projects"
ON public.projects FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'FOREMAN'));

-- RLS Policies for locations
CREATE POLICY "Admin and Office can manage locations"
ON public.locations FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'ADMIN') OR public.has_role(auth.uid(), 'OFFICE'))
WITH CHECK (public.has_role(auth.uid(), 'ADMIN') OR public.has_role(auth.uid(), 'OFFICE'));

CREATE POLICY "Foreman can view locations"
ON public.locations FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'FOREMAN'));

-- RLS Policies for user_roles
CREATE POLICY "Users can view their own roles"
ON public.user_roles FOR SELECT
TO authenticated
USING (user_id = auth.uid());

CREATE POLICY "Admin can manage all roles"
ON public.user_roles FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'ADMIN'))
WITH CHECK (public.has_role(auth.uid(), 'ADMIN'));

-- RLS Policies for profiles
CREATE POLICY "Users can view all profiles"
ON public.profiles FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Users can update their own profile"
ON public.profiles FOR UPDATE
TO authenticated
USING (id = auth.uid())
WITH CHECK (id = auth.uid());

CREATE POLICY "Users can insert their own profile"
ON public.profiles FOR INSERT
TO authenticated
WITH CHECK (id = auth.uid());

-- RLS Policies for staff
CREATE POLICY "Admin and Office can manage staff"
ON public.staff FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'ADMIN') OR public.has_role(auth.uid(), 'OFFICE'))
WITH CHECK (public.has_role(auth.uid(), 'ADMIN') OR public.has_role(auth.uid(), 'OFFICE'));

CREATE POLICY "Foreman can view staff"
ON public.staff FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'FOREMAN'));

-- RLS Policies for functions
CREATE POLICY "Everyone can view functions"
ON public.functions FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Admin can manage functions"
ON public.functions FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'ADMIN'))
WITH CHECK (public.has_role(auth.uid(), 'ADMIN'));

-- RLS Policies for machines
CREATE POLICY "Admin and Office can manage machines"
ON public.machines FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'ADMIN') OR public.has_role(auth.uid(), 'OFFICE'))
WITH CHECK (public.has_role(auth.uid(), 'ADMIN') OR public.has_role(auth.uid(), 'OFFICE'));

CREATE POLICY "Foreman can view machines"
ON public.machines FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'FOREMAN'));

-- RLS Policies for rate_cards (ONLY Admin and Office can see rates)
CREATE POLICY "Admin and Office can manage rate cards"
ON public.rate_cards FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'ADMIN') OR public.has_role(auth.uid(), 'OFFICE'))
WITH CHECK (public.has_role(auth.uid(), 'ADMIN') OR public.has_role(auth.uid(), 'OFFICE'));

-- RLS Policies for timesheets
CREATE POLICY "Foreman can manage their own timesheets"
ON public.timesheets FOR ALL
TO authenticated
USING (foreman_id = auth.uid())
WITH CHECK (foreman_id = auth.uid());

CREATE POLICY "Admin and Office can view all timesheets"
ON public.timesheets FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'ADMIN') OR public.has_role(auth.uid(), 'OFFICE'));

CREATE POLICY "Admin and Office can update timesheet status"
ON public.timesheets FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'ADMIN') OR public.has_role(auth.uid(), 'OFFICE'))
WITH CHECK (public.has_role(auth.uid(), 'ADMIN') OR public.has_role(auth.uid(), 'OFFICE'));

-- RLS Policies for timesheet_entries
CREATE POLICY "Foreman can manage entries for their timesheets"
ON public.timesheet_entries FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.timesheets
    WHERE timesheets.id = timesheet_entries.timesheet_id
    AND timesheets.foreman_id = auth.uid()
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.timesheets
    WHERE timesheets.id = timesheet_entries.timesheet_id
    AND timesheets.foreman_id = auth.uid()
  )
);

CREATE POLICY "Admin and Office can view all entries"
ON public.timesheet_entries FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'ADMIN') OR public.has_role(auth.uid(), 'OFFICE'));

-- RLS Policies for machine_usage
CREATE POLICY "Foreman can manage machine usage for their timesheets"
ON public.machine_usage FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.timesheets
    WHERE timesheets.id = machine_usage.timesheet_id
    AND timesheets.foreman_id = auth.uid()
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.timesheets
    WHERE timesheets.id = machine_usage.timesheet_id
    AND timesheets.foreman_id = auth.uid()
  )
);

CREATE POLICY "Admin and Office can view all machine usage"
ON public.machine_usage FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'ADMIN') OR public.has_role(auth.uid(), 'OFFICE'));

-- Create trigger function for updated_at
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Add updated_at triggers
CREATE TRIGGER update_clients_updated_at BEFORE UPDATE ON public.clients
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_projects_updated_at BEFORE UPDATE ON public.projects
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_locations_updated_at BEFORE UPDATE ON public.locations
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_staff_updated_at BEFORE UPDATE ON public.staff
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_machines_updated_at BEFORE UPDATE ON public.machines
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_rate_cards_updated_at BEFORE UPDATE ON public.rate_cards
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_timesheets_updated_at BEFORE UPDATE ON public.timesheets
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_timesheet_entries_updated_at BEFORE UPDATE ON public.timesheet_entries
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_machine_usage_updated_at BEFORE UPDATE ON public.machine_usage
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Create trigger to auto-create profile on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', 'User'),
    NEW.email
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Insert default functions
INSERT INTO public.functions (code, label, description) VALUES
('VOORMAN', 'Voorman', 'Leiding geven op locatie'),
('MACHINIST', 'Machinist', 'Bedienen van machines'),
('GRONDWERKER', 'Grondwerker', 'Grondwerk en graafwerkzaamheden'),
('STRATENMAKER', 'Stratenmaker', 'Bestrating en wegenwerk');