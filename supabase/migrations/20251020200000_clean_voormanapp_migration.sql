-- ========================================
-- CLEAN VOORMANAPP DATABASE MIGRATION
-- Created: 2025-10-20
-- Purpose: Complete clean migration for new Supabase cloud project
-- Tables: 22 essential tables for full functionality
-- ========================================

-- ========================================
-- 1. CREATE SCHEMAS
-- ========================================

-- Kantoor schema for office-specific tables
CREATE SCHEMA IF NOT EXISTS kantoor;
COMMENT ON SCHEMA kantoor IS 'Kantoor (office) specific tables - work orders, billing, client approvals';

-- Grant permissions
GRANT USAGE ON SCHEMA kantoor TO authenticated, anon, service_role;

-- ========================================
-- 2. CREATE HELPER FUNCTIONS
-- ========================================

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

-- Function to check if user can access a schema
CREATE OR REPLACE FUNCTION public.can_access_schema(schema_name TEXT)
RETURNS BOOLEAN AS $$
BEGIN
    CASE schema_name
        WHEN 'kantoor' THEN
            RETURN public.has_role(auth.uid(), 'OFFICE') OR public.has_role(auth.uid(), 'ADMIN');
        WHEN 'public' THEN
            RETURN true;
        ELSE
            RETURN false;
    END CASE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get available portals for user
CREATE OR REPLACE FUNCTION public.get_user_portals(p_user_id UUID)
RETURNS TABLE(
    portal TEXT,
    display_name TEXT,
    route TEXT,
    icon TEXT
) AS $$
BEGIN
    RETURN QUERY
    SELECT DISTINCT
        CASE ur.role
            WHEN 'ADMIN' THEN 'admin'
            WHEN 'OFFICE' THEN 'office'
            WHEN 'FOREMAN' THEN 'foreman'
            WHEN 'CLIENT' THEN 'client'
        END as portal,
        CASE ur.role
            WHEN 'ADMIN' THEN 'Admin Panel'
            WHEN 'OFFICE' THEN 'Kantoor Portaal'
            WHEN 'FOREMAN' THEN 'Voorman App'
            WHEN 'CLIENT' THEN 'Client Portal'
        END as display_name,
        CASE ur.role
            WHEN 'ADMIN' THEN '/admin'
            WHEN 'OFFICE' THEN '/office'
            WHEN 'FOREMAN' THEN '/foreman'
            WHEN 'CLIENT' THEN '/client'
        END as route,
        CASE ur.role
            WHEN 'ADMIN' THEN 'shield'
            WHEN 'OFFICE' THEN 'building'
            WHEN 'FOREMAN' THEN 'clipboard'
            WHEN 'CLIENT' THEN 'user'
        END as icon
    FROM public.user_roles ur
    WHERE ur.user_id = p_user_id
    ORDER BY
        CASE ur.role
            WHEN 'ADMIN' THEN 1
            WHEN 'OFFICE' THEN 2
            WHEN 'FOREMAN' THEN 3
            WHEN 'CLIENT' THEN 4
        END;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ========================================
-- 3. CREATE TIER 1: AUTHENTICATION & MASTER DATA
-- ========================================

-- Profiles table (user profiles linked to auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
    email TEXT,
    full_name TEXT,
    avatar_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- User roles table (RBAC)
CREATE TABLE IF NOT EXISTS public.user_roles (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    role TEXT NOT NULL CHECK (role IN ('ADMIN', 'OFFICE', 'FOREMAN', 'CLIENT')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, role)
);

-- Clients table (customer master data)
CREATE TABLE IF NOT EXISTS public.clients (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT,
    address TEXT,
    kvk TEXT,
    billing_email TEXT,
    contact_phone TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Staff table (employee master data)
CREATE TABLE IF NOT EXISTS public.staff (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    email TEXT UNIQUE,
    hourly_rate DECIMAL(10,2),
    zzp BOOLEAN DEFAULT false,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Functions table (job function codes)
CREATE TABLE IF NOT EXISTS public.functions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Machines table (equipment master data)
CREATE TABLE IF NOT EXISTS public.machines (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    unit TEXT DEFAULT 'HOUR' CHECK (unit IN ('HOUR', 'DAY')),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Projects table (project master data)
CREATE TABLE IF NOT EXISTS public.projects (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    client_id UUID REFERENCES public.clients(id) ON DELETE CASCADE,
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Locations table (job site locations)
CREATE TABLE IF NOT EXISTS public.locations (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
    address TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Rate cards table (pricing master data)
CREATE TABLE IF NOT EXISTS public.rate_cards (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    function_id UUID REFERENCES public.functions(id),
    machine_id UUID REFERENCES public.machines(id),
    rate DECIMAL(10,2) NOT NULL,
    scope TEXT DEFAULT 'GLOBAL' CHECK (scope IN ('GLOBAL', 'CLIENT', 'PROJECT')),
    client_id UUID REFERENCES public.clients(id),
    project_id UUID REFERENCES public.projects(id),
    valid_from DATE DEFAULT CURRENT_DATE,
    valid_until DATE,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CHECK (
        (function_id IS NOT NULL AND machine_id IS NULL) OR
        (function_id IS NULL AND machine_id IS NOT NULL)
    )
);

-- ========================================
-- 4. CREATE TIER 2: CORE WORKFLOW
-- ========================================

-- Timesheets table (daily timesheet records)
CREATE TABLE IF NOT EXISTS public.timesheets (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    week_number INTEGER NOT NULL,
    year INTEGER NOT NULL,
    date DATE NOT NULL,
    location_id UUID REFERENCES public.locations(id),
    project_id UUID REFERENCES public.projects(id),
    foreman_id UUID REFERENCES public.staff(id),
    status TEXT DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'SUBMITTED', 'APPROVED', 'REJECTED', 'LOCKED')),
    notes TEXT,
    submitted_at TIMESTAMPTZ,
    approved_at TIMESTAMPTZ,
    approved_by UUID REFERENCES public.profiles(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add missing columns if they don't exist
DO $$ 
BEGIN
    -- Add date column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'timesheets' AND column_name = 'date' AND table_schema = 'public') THEN
        ALTER TABLE public.timesheets ADD COLUMN date DATE;
    END IF;
    
    -- Add week_number column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'timesheets' AND column_name = 'week_number' AND table_schema = 'public') THEN
        ALTER TABLE public.timesheets ADD COLUMN week_number INTEGER;
    END IF;
    
    -- Add year column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'timesheets' AND column_name = 'year' AND table_schema = 'public') THEN
        ALTER TABLE public.timesheets ADD COLUMN year INTEGER;
    END IF;
END $$;

-- Timesheet entries table (individual worker entries)
CREATE TABLE IF NOT EXISTS public.timesheet_entries (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    timesheet_id UUID REFERENCES public.timesheets(id) ON DELETE CASCADE NOT NULL,
    staff_id UUID REFERENCES public.staff(id) NOT NULL,
    function_id UUID REFERENCES public.functions(id),
    hours_decimal DECIMAL(5,2) DEFAULT 0,
    regular_hours DECIMAL(5,2) DEFAULT 0,
    overtime_hours DECIMAL(5,2) DEFAULT 0,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add missing columns if they don't exist
DO $$ 
BEGIN
    -- Add hours_decimal column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'timesheet_entries' AND column_name = 'hours_decimal' AND table_schema = 'public') THEN
        ALTER TABLE public.timesheet_entries ADD COLUMN hours_decimal DECIMAL(5,2) DEFAULT 0;
    END IF;
    
    -- Add regular_hours column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'timesheet_entries' AND column_name = 'regular_hours' AND table_schema = 'public') THEN
        ALTER TABLE public.timesheet_entries ADD COLUMN regular_hours DECIMAL(5,2) DEFAULT 0;
    END IF;
    
    -- Add overtime_hours column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'timesheet_entries' AND column_name = 'overtime_hours' AND table_schema = 'public') THEN
        ALTER TABLE public.timesheet_entries ADD COLUMN overtime_hours DECIMAL(5,2) DEFAULT 0;
    END IF;
END $$;

-- Machine usage table (equipment usage tracking)
CREATE TABLE IF NOT EXISTS public.machine_usage (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    timesheet_id UUID REFERENCES public.timesheets(id) ON DELETE CASCADE NOT NULL,
    timesheet_entry_id UUID REFERENCES public.timesheet_entries(id) ON DELETE CASCADE,
    machine_id UUID REFERENCES public.machines(id) NOT NULL,
    quantity DECIMAL(10,2) DEFAULT 1,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Overtime hours table (overtime tracking)
CREATE TABLE IF NOT EXISTS public.overtime_hours (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    timesheet_entry_id UUID REFERENCES public.timesheet_entries(id) ON DELETE CASCADE NOT NULL,
    day_of_week TEXT CHECK (day_of_week IN ('MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY')),
    hours DECIMAL(5,2) NOT NULL DEFAULT 0,
    percentage INTEGER NOT NULL DEFAULT 150,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ========================================
-- 5. CREATE TIER 3: BILLING & STATEMENTS
-- ========================================

-- Weekly statements table (weekly billing records)
CREATE TABLE IF NOT EXISTS public.weekly_statements (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    week_number INTEGER NOT NULL,
    year INTEGER NOT NULL,
    project_id UUID REFERENCES public.projects(id),
    location_id UUID REFERENCES public.locations(id),
    total_hours DECIMAL(10,2) DEFAULT 0,
    total_cost DECIMAL(10,2) DEFAULT 0,
    status TEXT DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'APPROVED', 'SENT', 'PAID')),
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Work orders table (invoice/work order documents)
CREATE TABLE IF NOT EXISTS public.work_orders (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    work_order_number TEXT UNIQUE NOT NULL,
    client_id UUID REFERENCES public.clients(id),
    project_id UUID REFERENCES public.projects(id),
    weekly_statement_id UUID REFERENCES public.weekly_statements(id),
    status TEXT DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'SENT', 'APPROVED', 'REJECTED', 'EXPIRED', 'INVOICED')),
    total_amount DECIMAL(10,2),
    description TEXT,
    sent_at TIMESTAMPTZ,
    approved_at TIMESTAMPTZ,
    rejected_at TIMESTAMPTZ,
    invoice_sent_at TIMESTAMPTZ,
    invoice_sent_to_email TEXT,
    invoice_number TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ========================================
-- 6. CREATE TIER 4: CLIENT PORTAL
-- ========================================

-- Client portal users table (client authentication)
CREATE TABLE IF NOT EXISTS public.client_portal_users (
    id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    full_name TEXT,
    company_name TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Client access table (multi-client access permissions)
CREATE TABLE IF NOT EXISTS public.client_access (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    client_id UUID REFERENCES public.clients(id) ON DELETE CASCADE NOT NULL,
    user_id UUID REFERENCES public.client_portal_users(id) ON DELETE CASCADE NOT NULL,
    access_level TEXT DEFAULT 'READ' CHECK (access_level IN ('READ', 'WRITE', 'ADMIN')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(client_id, user_id)
);

-- User client access table (user-to-client mapping)
CREATE TABLE IF NOT EXISTS public.user_client_access (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    client_id UUID REFERENCES public.clients(id) ON DELETE CASCADE NOT NULL,
    can_approve BOOLEAN DEFAULT false,
    can_reject BOOLEAN DEFAULT false,
    can_view_history BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, client_id)
);

-- Client approvals table (kantoor schema)
CREATE TABLE IF NOT EXISTS kantoor.client_approvals (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    work_order_id UUID REFERENCES public.work_orders(id) ON DELETE CASCADE NOT NULL,
    client_portal_user_id UUID REFERENCES public.profiles(id),
    action TEXT NOT NULL CHECK (action IN ('APPROVED', 'REJECTED')),
    notes TEXT,
    signature_url TEXT,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Work order signatures table
CREATE TABLE IF NOT EXISTS public.work_order_signatures (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    work_order_id UUID REFERENCES public.work_orders(id) ON DELETE CASCADE NOT NULL,
    signature_data TEXT NOT NULL,
    signed_by_name TEXT,
    signed_by_email TEXT,
    signed_at TIMESTAMPTZ DEFAULT NOW(),
    ip_address INET,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ========================================
-- 7. CREATE TIER 5: CONFIGURATION
-- ========================================

-- PDF configuration table
CREATE TABLE IF NOT EXISTS public.pdf_configuration (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    company_name TEXT,
    company_address TEXT,
    company_email TEXT,
    company_phone TEXT,
    company_kvk TEXT,
    logo_url TEXT,
    header_text TEXT,
    footer_text TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Saved emails table (view for email templates)
CREATE TABLE IF NOT EXISTS public.saved_emails (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    template_name TEXT NOT NULL,
    subject TEXT,
    body TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ========================================
-- 8. CREATE INDEXES FOR PERFORMANCE
-- ========================================

-- Profiles indexes
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(email);

-- User roles indexes
CREATE INDEX IF NOT EXISTS idx_user_roles_user_id ON public.user_roles(user_id);
CREATE INDEX IF NOT EXISTS idx_user_roles_role ON public.user_roles(role);

-- Clients indexes
CREATE INDEX IF NOT EXISTS idx_clients_is_active ON public.clients(is_active);

-- Staff indexes
CREATE INDEX IF NOT EXISTS idx_staff_user_id ON public.staff(user_id);
CREATE INDEX IF NOT EXISTS idx_staff_email ON public.staff(email);
CREATE INDEX IF NOT EXISTS idx_staff_is_active ON public.staff(is_active);

-- Projects indexes
CREATE INDEX IF NOT EXISTS idx_projects_client_id ON public.projects(client_id);
CREATE INDEX IF NOT EXISTS idx_projects_is_active ON public.projects(is_active);

-- Locations indexes
CREATE INDEX IF NOT EXISTS idx_locations_project_id ON public.locations(project_id);

-- Timesheets indexes
CREATE INDEX IF NOT EXISTS idx_timesheets_week_year ON public.timesheets(week_number, year);
CREATE INDEX IF NOT EXISTS idx_timesheets_date ON public.timesheets(date);
CREATE INDEX IF NOT EXISTS idx_timesheets_location_id ON public.timesheets(location_id);
CREATE INDEX IF NOT EXISTS idx_timesheets_project_id ON public.timesheets(project_id);
CREATE INDEX IF NOT EXISTS idx_timesheets_status ON public.timesheets(status);

-- Timesheet entries indexes
CREATE INDEX IF NOT EXISTS idx_timesheet_entries_timesheet_id ON public.timesheet_entries(timesheet_id);
CREATE INDEX IF NOT EXISTS idx_timesheet_entries_staff_id ON public.timesheet_entries(staff_id);
CREATE INDEX IF NOT EXISTS idx_timesheet_entries_function_id ON public.timesheet_entries(function_id);

-- Machine usage indexes
CREATE INDEX IF NOT EXISTS idx_machine_usage_timesheet_id ON public.machine_usage(timesheet_id);
CREATE INDEX IF NOT EXISTS idx_machine_usage_machine_id ON public.machine_usage(machine_id);

-- Weekly statements indexes
CREATE INDEX IF NOT EXISTS idx_weekly_statements_week_year ON public.weekly_statements(week_number, year);
CREATE INDEX IF NOT EXISTS idx_weekly_statements_project_id ON public.weekly_statements(project_id);

-- Work orders indexes
CREATE INDEX IF NOT EXISTS idx_work_orders_client_id ON public.work_orders(client_id);
CREATE INDEX IF NOT EXISTS idx_work_orders_project_id ON public.work_orders(project_id);
CREATE INDEX IF NOT EXISTS idx_work_orders_status ON public.work_orders(status);
CREATE INDEX IF NOT EXISTS idx_work_orders_work_order_number ON public.work_orders(work_order_number);

-- Client approvals indexes
CREATE INDEX IF NOT EXISTS idx_client_approvals_work_order_id ON kantoor.client_approvals(work_order_id);

-- ========================================
-- 9. ENABLE ROW LEVEL SECURITY
-- ========================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.functions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.machines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rate_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.timesheets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.timesheet_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.machine_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.overtime_hours ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weekly_statements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.work_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.client_portal_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.client_access ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_client_access ENABLE ROW LEVEL SECURITY;
ALTER TABLE kantoor.client_approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.work_order_signatures ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pdf_configuration ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_emails ENABLE ROW LEVEL SECURITY;

-- ========================================
-- 10. CREATE RLS POLICIES
-- ========================================

-- ========================================
-- PROFILES POLICIES
-- ========================================

-- Users can read own profile
CREATE POLICY "Users can read own profile"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

-- Users can update own profile
CREATE POLICY "Users can update own profile"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Authenticated users can insert own profile during signup
CREATE POLICY "Authenticated users can insert own profile during signup"
  ON public.profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- Service role can do anything (for triggers)
CREATE POLICY "Service role full access to profiles"
  ON public.profiles
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- ========================================
-- USER_ROLES POLICIES
-- ========================================

-- Users can read own roles
CREATE POLICY "Users can read own roles"
  ON public.user_roles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Admins can read all roles
CREATE POLICY "Admins can read all roles"
  ON public.user_roles
  FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'ADMIN'));

-- Admins can manage all user roles
CREATE POLICY "Admins can manage user_roles"
  ON public.user_roles
  FOR ALL
  TO authenticated
  USING (public.has_role(auth.uid(), 'ADMIN'))
  WITH CHECK (public.has_role(auth.uid(), 'ADMIN'));

-- Authenticated users can insert own role during signup
CREATE POLICY "Authenticated users can insert own role during signup"
  ON public.user_roles
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Service role full access (for triggers)
CREATE POLICY "Service role full access to user_roles"
  ON public.user_roles
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- ========================================
-- MASTER DATA POLICIES (clients, staff, functions, machines, projects, locations, rate_cards)
-- ========================================

-- Authenticated users can read all master data
CREATE POLICY "Authenticated users can read clients" ON public.clients FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can read staff" ON public.staff FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can read functions" ON public.functions FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can read machines" ON public.machines FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can read projects" ON public.projects FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can read locations" ON public.locations FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can read rate_cards" ON public.rate_cards FOR SELECT TO authenticated USING (true);

-- ADMIN and OFFICE can manage all master data
CREATE POLICY "ADMIN/OFFICE can manage clients" ON public.clients FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'ADMIN') OR public.has_role(auth.uid(), 'OFFICE'))
  WITH CHECK (public.has_role(auth.uid(), 'ADMIN') OR public.has_role(auth.uid(), 'OFFICE'));

CREATE POLICY "ADMIN/OFFICE can manage staff" ON public.staff FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'ADMIN') OR public.has_role(auth.uid(), 'OFFICE'))
  WITH CHECK (public.has_role(auth.uid(), 'ADMIN') OR public.has_role(auth.uid(), 'OFFICE'));

CREATE POLICY "ADMIN/OFFICE can manage functions" ON public.functions FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'ADMIN') OR public.has_role(auth.uid(), 'OFFICE'))
  WITH CHECK (public.has_role(auth.uid(), 'ADMIN') OR public.has_role(auth.uid(), 'OFFICE'));

CREATE POLICY "ADMIN/OFFICE can manage machines" ON public.machines FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'ADMIN') OR public.has_role(auth.uid(), 'OFFICE'))
  WITH CHECK (public.has_role(auth.uid(), 'ADMIN') OR public.has_role(auth.uid(), 'OFFICE'));

CREATE POLICY "ADMIN/OFFICE can manage projects" ON public.projects FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'ADMIN') OR public.has_role(auth.uid(), 'OFFICE'))
  WITH CHECK (public.has_role(auth.uid(), 'ADMIN') OR public.has_role(auth.uid(), 'OFFICE'));

CREATE POLICY "ADMIN/OFFICE can manage locations" ON public.locations FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'ADMIN') OR public.has_role(auth.uid(), 'OFFICE'))
  WITH CHECK (public.has_role(auth.uid(), 'ADMIN') OR public.has_role(auth.uid(), 'OFFICE'));

CREATE POLICY "ADMIN/OFFICE can manage rate_cards" ON public.rate_cards FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'ADMIN') OR public.has_role(auth.uid(), 'OFFICE'))
  WITH CHECK (public.has_role(auth.uid(), 'ADMIN') OR public.has_role(auth.uid(), 'OFFICE'));

-- ========================================
-- TIMESHEET POLICIES
-- ========================================

-- Authenticated users can read all timesheets
CREATE POLICY "Authenticated users can read timesheets" ON public.timesheets FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can read timesheet_entries" ON public.timesheet_entries FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can read machine_usage" ON public.machine_usage FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can read overtime_hours" ON public.overtime_hours FOR SELECT TO authenticated USING (true);

-- FOREMAN can create and update timesheets
CREATE POLICY "FOREMAN can create timesheets" ON public.timesheets FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'FOREMAN') OR public.has_role(auth.uid(), 'ADMIN'));

CREATE POLICY "FOREMAN can update timesheets" ON public.timesheets FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'FOREMAN') OR public.has_role(auth.uid(), 'ADMIN'))
  WITH CHECK (public.has_role(auth.uid(), 'FOREMAN') OR public.has_role(auth.uid(), 'ADMIN'));

-- FOREMAN can manage timesheet entries
CREATE POLICY "FOREMAN can manage timesheet_entries" ON public.timesheet_entries FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'FOREMAN') OR public.has_role(auth.uid(), 'ADMIN'))
  WITH CHECK (public.has_role(auth.uid(), 'FOREMAN') OR public.has_role(auth.uid(), 'ADMIN'));

-- FOREMAN can manage machine usage
CREATE POLICY "FOREMAN can manage machine_usage" ON public.machine_usage FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'FOREMAN') OR public.has_role(auth.uid(), 'ADMIN'))
  WITH CHECK (public.has_role(auth.uid(), 'FOREMAN') OR public.has_role(auth.uid(), 'ADMIN'));

-- FOREMAN can manage overtime hours
CREATE POLICY "FOREMAN can manage overtime_hours" ON public.overtime_hours FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'FOREMAN') OR public.has_role(auth.uid(), 'ADMIN'))
  WITH CHECK (public.has_role(auth.uid(), 'FOREMAN') OR public.has_role(auth.uid(), 'ADMIN'));

-- OFFICE can update timesheets (for approval)
CREATE POLICY "OFFICE can update timesheets for approval" ON public.timesheets FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'OFFICE') OR public.has_role(auth.uid(), 'ADMIN'))
  WITH CHECK (public.has_role(auth.uid(), 'OFFICE') OR public.has_role(auth.uid(), 'ADMIN'));

-- ========================================
-- BILLING POLICIES
-- ========================================

-- Authenticated users can read weekly statements and work orders
CREATE POLICY "Authenticated users can read weekly_statements" ON public.weekly_statements FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can read work_orders" ON public.work_orders FOR SELECT TO authenticated USING (true);

-- OFFICE can manage weekly statements
CREATE POLICY "OFFICE can manage weekly_statements" ON public.weekly_statements FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'OFFICE') OR public.has_role(auth.uid(), 'ADMIN'))
  WITH CHECK (public.has_role(auth.uid(), 'OFFICE') OR public.has_role(auth.uid(), 'ADMIN'));

-- OFFICE can manage work orders
CREATE POLICY "OFFICE can manage work_orders" ON public.work_orders FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'OFFICE') OR public.has_role(auth.uid(), 'ADMIN'))
  WITH CHECK (public.has_role(auth.uid(), 'OFFICE') OR public.has_role(auth.uid(), 'ADMIN'));

-- ========================================
-- CLIENT PORTAL POLICIES
-- ========================================

-- ADMIN can manage client portal users
CREATE POLICY "ADMIN can manage client_portal_users" ON public.client_portal_users FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'ADMIN'))
  WITH CHECK (public.has_role(auth.uid(), 'ADMIN'));

-- Users can read own client portal profile
CREATE POLICY "Users can read own client_portal_users" ON public.client_portal_users FOR SELECT TO authenticated
  USING (auth.uid() = id);

-- ADMIN can manage client access
CREATE POLICY "ADMIN can manage client_access" ON public.client_access FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'ADMIN'))
  WITH CHECK (public.has_role(auth.uid(), 'ADMIN'));

CREATE POLICY "ADMIN can manage user_client_access" ON public.user_client_access FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'ADMIN'))
  WITH CHECK (public.has_role(auth.uid(), 'ADMIN'));

-- CLIENT can read own client access
CREATE POLICY "Users can read own client_access" ON public.client_access FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can read own user_client_access" ON public.user_client_access FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

-- CLIENT can create approvals
CREATE POLICY "CLIENT can create client_approvals" ON kantoor.client_approvals FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'CLIENT') OR public.has_role(auth.uid(), 'ADMIN'));

-- Authenticated users can read client approvals
CREATE POLICY "Authenticated users can read client_approvals" ON kantoor.client_approvals FOR SELECT TO authenticated USING (true);

-- CLIENT can create work order signatures
CREATE POLICY "CLIENT can create work_order_signatures" ON public.work_order_signatures FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'CLIENT') OR public.has_role(auth.uid(), 'ADMIN'));

-- Authenticated users can read signatures
CREATE POLICY "Authenticated users can read work_order_signatures" ON public.work_order_signatures FOR SELECT TO authenticated USING (true);

-- ========================================
-- CONFIGURATION POLICIES
-- ========================================

-- OFFICE can manage PDF configuration
CREATE POLICY "OFFICE can manage pdf_configuration" ON public.pdf_configuration FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'OFFICE') OR public.has_role(auth.uid(), 'ADMIN'))
  WITH CHECK (public.has_role(auth.uid(), 'OFFICE') OR public.has_role(auth.uid(), 'ADMIN'));

-- OFFICE can manage saved emails
CREATE POLICY "OFFICE can manage saved_emails" ON public.saved_emails FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'OFFICE') OR public.has_role(auth.uid(), 'ADMIN'))
  WITH CHECK (public.has_role(auth.uid(), 'OFFICE') OR public.has_role(auth.uid(), 'ADMIN'));

-- ========================================
-- 11. GRANT PERMISSIONS
-- ========================================

GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA kantoor TO authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA kantoor TO authenticated, service_role;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO authenticated, service_role;

-- ========================================
-- MIGRATION COMPLETE
-- ========================================
-- Database: VoormanApp Clean Migration
-- Tables: 22 essential tables
-- Schemas: public, kantoor
-- Functions: 3 helper functions
-- RLS Policies: Self-registration enabled
-- ========================================
