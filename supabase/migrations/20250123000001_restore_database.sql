-- Direct database restoration migration
-- This will create all tables and add mock data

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
ALTER TABLE public.rate_cards ENABLE ROW LEVEL SECURITY;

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
CREATE POLICY "Allow all operations" ON public.rate_cards FOR ALL USING (true);
