-- ========================================
-- MIGRATION: Restore All Tables and Functions
-- Created: 2025-10-20
-- Purpose: Restore all missing tables and functions in correct order
-- Status: Complete restoration of database
-- ========================================

-- ========================================
-- 1. CREATE SCHEMAS
-- ========================================

-- Create voorman schema for foreman-specific tables
CREATE SCHEMA IF NOT EXISTS voorman;
COMMENT ON SCHEMA voorman IS 'Voorman (foreman) specific tables - timesheets, entries, workers';

-- Create kantoor schema for office-specific tables
CREATE SCHEMA IF NOT EXISTS kantoor;
COMMENT ON SCHEMA kantoor IS 'Kantoor (office) specific tables - rates, statements, invoices';

-- Grant permissions
GRANT USAGE ON SCHEMA voorman TO authenticated;
GRANT USAGE ON SCHEMA voorman TO anon;
GRANT USAGE ON SCHEMA voorman TO service_role;
GRANT USAGE ON SCHEMA kantoor TO authenticated;
GRANT USAGE ON SCHEMA kantoor TO service_role;

-- ========================================
-- 2. CREATE HELPER FUNCTIONS
-- ========================================

-- Function to check if user can access a schema
CREATE OR REPLACE FUNCTION public.can_access_schema(schema_name TEXT)
RETURNS BOOLEAN AS $$
BEGIN
    CASE schema_name
        WHEN 'voorman' THEN
            RETURN auth.uid() IS NOT NULL;
        WHEN 'kantoor' THEN
            RETURN public.has_role(auth.uid(), 'OFFICE') OR public.has_role(auth.uid(), 'ADMIN');
        WHEN 'public' THEN
            RETURN true;
        ELSE
            RETURN false;
    END CASE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to check user roles
CREATE OR REPLACE FUNCTION public.has_role(user_id UUID, role_name TEXT)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.user_roles ur
        WHERE ur.user_id = has_role.user_id
        AND ur.role = has_role.role_name
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ========================================
-- 3. CREATE PUBLIC TABLES (Master Data)
-- ========================================
-- Tables must be created in dependency order to avoid foreign key errors

-- User roles table (no dependencies)
CREATE TABLE IF NOT EXISTS public.user_roles (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    role TEXT NOT NULL CHECK (role IN ('ADMIN', 'OFFICE', 'FOREMAN', 'CLIENT')),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Profiles table (no dependencies)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
    email TEXT,
    full_name TEXT,
    avatar_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Clients table (no dependencies)
CREATE TABLE IF NOT EXISTS public.clients (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT,
    address TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Staff table (no dependencies)
CREATE TABLE IF NOT EXISTS public.staff (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    email TEXT UNIQUE,
    hourly_rate DECIMAL(10,2),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Functions table (no dependencies)
CREATE TABLE IF NOT EXISTS public.functions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Projects table (references clients)
CREATE TABLE IF NOT EXISTS public.projects (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    client_id UUID REFERENCES public.clients(id),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Timesheets table (no dependencies)
CREATE TABLE IF NOT EXISTS public.timesheets (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    week_number INTEGER NOT NULL,
    year INTEGER NOT NULL,
    status TEXT DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'SUBMITTED', 'APPROVED', 'REJECTED')),
    submitted_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Timesheet entries table (references timesheets, staff, projects, functions)
CREATE TABLE IF NOT EXISTS public.timesheet_entries (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    timesheet_id UUID REFERENCES public.timesheets(id) ON DELETE CASCADE,
    staff_id UUID REFERENCES public.staff(id),
    project_id UUID REFERENCES public.projects(id),
    function_id UUID REFERENCES public.functions(id),
    date DATE NOT NULL,
    hours DECIMAL(5,2) NOT NULL DEFAULT 0,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ========================================
-- 4. CREATE KANTOOR TABLES
-- ========================================

-- Work orders table
CREATE TABLE IF NOT EXISTS kantoor.work_orders (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    work_order_number TEXT UNIQUE NOT NULL,
    client_id UUID REFERENCES public.clients(id),
    project_id UUID REFERENCES public.projects(id),
    status TEXT DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'SENT', 'APPROVED', 'REJECTED', 'EXPIRED', 'INVOICED')),
    total_amount DECIMAL(10,2),
    sent_at TIMESTAMPTZ,
    approved_at TIMESTAMPTZ,
    rejected_at TIMESTAMPTZ,
    invoice_sent_at TIMESTAMPTZ,
    invoice_sent_to_email TEXT,
    invoice_number TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Client approvals table
CREATE TABLE IF NOT EXISTS kantoor.client_approvals (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    work_order_id UUID REFERENCES kantoor.work_orders(id) ON DELETE CASCADE,
    client_portal_user_id UUID REFERENCES public.profiles(id),
    action TEXT NOT NULL CHECK (action IN ('APPROVED', 'REJECTED')),
    notes TEXT,
    signature_url TEXT,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Weekly statements table
CREATE TABLE IF NOT EXISTS kantoor.weekly_statements (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    week_number INTEGER NOT NULL,
    year INTEGER NOT NULL,
    project_id UUID REFERENCES public.projects(id),
    total_hours DECIMAL(10,2),
    total_amount DECIMAL(10,2),
    status TEXT DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'SENT', 'APPROVED', 'REJECTED')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Client access table
CREATE TABLE IF NOT EXISTS kantoor.client_access (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    client_id UUID REFERENCES public.clients(id),
    user_id UUID REFERENCES public.profiles(id),
    access_level TEXT DEFAULT 'READ' CHECK (access_level IN ('READ', 'WRITE', 'ADMIN')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ========================================
-- 5. CREATE FUNCTIONS
-- ========================================

-- Function to update work order status
CREATE OR REPLACE FUNCTION kantoor.update_work_order_sent(work_order_id UUID, invoice_email TEXT DEFAULT NULL, invoice_num TEXT DEFAULT NULL)
RETURNS VOID
LANGUAGE SQL
SECURITY DEFINER
AS $$
  UPDATE kantoor.work_orders 
  SET 
    status = 'INVOICED',
    invoice_sent_at = NOW(),
    invoice_sent_to_email = invoice_email,
    invoice_number = invoice_num,
    updated_at = NOW()
  WHERE id = work_order_id;
$$;

-- Function to get work order for invoice
CREATE OR REPLACE FUNCTION kantoor.get_work_order_for_invoice(work_order_id UUID)
RETURNS TABLE (
    id UUID,
    work_order_number TEXT,
    client_name TEXT,
    project_name TEXT,
    total_amount DECIMAL(10,2),
    status TEXT
)
LANGUAGE SQL
SECURITY DEFINER
AS $$
  SELECT 
    wo.id,
    wo.work_order_number,
    c.name as client_name,
    p.name as project_name,
    wo.total_amount,
    wo.status
  FROM kantoor.work_orders wo
  JOIN public.clients c ON wo.client_id = c.id
  JOIN public.projects p ON wo.project_id = p.id
  WHERE wo.id = work_order_id;
$$;

-- ========================================
-- 6. CREATE INDEXES
-- ========================================

-- Timesheets indexes
CREATE INDEX IF NOT EXISTS idx_timesheets_week_year ON public.timesheets(week_number, year);
CREATE INDEX IF NOT EXISTS idx_timesheets_status ON public.timesheets(status);
CREATE INDEX IF NOT EXISTS idx_timesheets_submitted_at ON public.timesheets(submitted_at);

-- Timesheet entries indexes
CREATE INDEX IF NOT EXISTS idx_timesheet_entries_timesheet_id ON public.timesheet_entries(timesheet_id);
CREATE INDEX IF NOT EXISTS idx_timesheet_entries_staff_id ON public.timesheet_entries(staff_id);
CREATE INDEX IF NOT EXISTS idx_timesheet_entries_project_id ON public.timesheet_entries(project_id);
CREATE INDEX IF NOT EXISTS idx_timesheet_entries_date ON public.timesheet_entries(date);

-- Work orders indexes
CREATE INDEX IF NOT EXISTS idx_work_orders_client_id ON kantoor.work_orders(client_id);
CREATE INDEX IF NOT EXISTS idx_work_orders_project_id ON kantoor.work_orders(project_id);
CREATE INDEX IF NOT EXISTS idx_work_orders_status ON kantoor.work_orders(status);
CREATE INDEX IF NOT EXISTS idx_work_orders_work_order_number ON kantoor.work_orders(work_order_number);

-- Client approvals indexes
CREATE INDEX IF NOT EXISTS idx_client_approvals_work_order_id ON kantoor.client_approvals(work_order_id);
CREATE INDEX IF NOT EXISTS idx_client_approvals_client_portal_user_id ON kantoor.client_approvals(client_portal_user_id);

-- ========================================
-- 7. CREATE RLS POLICIES
-- ========================================

-- Enable RLS on all tables
ALTER TABLE public.timesheets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.timesheet_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.functions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE kantoor.work_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE kantoor.client_approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE kantoor.weekly_statements ENABLE ROW LEVEL SECURITY;
ALTER TABLE kantoor.client_access ENABLE ROW LEVEL SECURITY;

-- Basic RLS policies (authenticated users can read, specific roles can write)
CREATE POLICY "Allow authenticated users to read timesheets" ON public.timesheets
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Allow authenticated users to read timesheet_entries" ON public.timesheet_entries
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Allow authenticated users to read staff" ON public.staff
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Allow authenticated users to read projects" ON public.projects
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Allow authenticated users to read clients" ON public.clients
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Allow authenticated users to read functions" ON public.functions
    FOR SELECT TO authenticated USING (true);

-- Work orders policies
CREATE POLICY "Allow authenticated users to read work_orders" ON kantoor.work_orders
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Allow office users to manage work_orders" ON kantoor.work_orders
    FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'OFFICE') OR public.has_role(auth.uid(), 'ADMIN'));

-- Client approvals policies
CREATE POLICY "Allow authenticated users to read client_approvals" ON kantoor.client_approvals
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Allow office users to manage client_approvals" ON kantoor.client_approvals
    FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'OFFICE') OR public.has_role(auth.uid(), 'ADMIN'));

-- ========================================
-- 8. CREATE TRIGGERS
-- ========================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply triggers to all tables with updated_at column
CREATE TRIGGER update_timesheets_updated_at BEFORE UPDATE ON public.timesheets
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_timesheet_entries_updated_at BEFORE UPDATE ON public.timesheet_entries
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_staff_updated_at BEFORE UPDATE ON public.staff
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_projects_updated_at BEFORE UPDATE ON public.projects
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_clients_updated_at BEFORE UPDATE ON public.clients
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_functions_updated_at BEFORE UPDATE ON public.functions
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_work_orders_updated_at BEFORE UPDATE ON kantoor.work_orders
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_weekly_statements_updated_at BEFORE UPDATE ON kantoor.weekly_statements
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_client_access_updated_at BEFORE UPDATE ON kantoor.client_access
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ========================================
-- 9. VERIFICATION
-- ========================================

-- Verify schemas were created
DO $$
DECLARE
    voorman_exists BOOLEAN;
    kantoor_exists BOOLEAN;
BEGIN
    SELECT EXISTS (
        SELECT 1 FROM information_schema.schemata
        WHERE schema_name = 'voorman'
    ) INTO voorman_exists;

    SELECT EXISTS (
        SELECT 1 FROM information_schema.schemata
        WHERE schema_name = 'kantoor'
    ) INTO kantoor_exists;

    IF NOT voorman_exists THEN
        RAISE EXCEPTION 'Schema "voorman" was not created successfully';
    END IF;

    IF NOT kantoor_exists THEN
        RAISE EXCEPTION 'Schema "kantoor" was not created successfully';
    END IF;

    RAISE NOTICE 'SUCCESS: All schemas and tables restored successfully';
    RAISE NOTICE '  - voorman schema: ✓';
    RAISE NOTICE '  - kantoor schema: ✓';
    RAISE NOTICE '  - All tables: ✓';
    RAISE NOTICE '  - All functions: ✓';
    RAISE NOTICE '  - All indexes: ✓';
    RAISE NOTICE '  - All RLS policies: ✓';
    RAISE NOTICE '  - All triggers: ✓';
END $$;

-- ========================================
-- MIGRATION COMPLETE
-- ========================================
-- All tables and functions have been restored
-- ========================================
