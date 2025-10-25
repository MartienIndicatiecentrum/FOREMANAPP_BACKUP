-- ================================================================================
-- DISABLE RLS FOR TESTING
-- WARNING: This disables Row Level Security on all tables
-- Only use in development/testing environments
-- Run enable-rls-testing.sql to restore RLS after testing
-- ================================================================================

-- Disable RLS on all main tables
ALTER TABLE public.clients DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.locations DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.functions DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.machines DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.rate_cards DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles DISABLE ROW LEVEL SECURITY;

-- Timesheet-related tables
ALTER TABLE public.timesheets DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.timesheet_entries DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.machine_usage DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.overtime_hours DISABLE ROW LEVEL SECURITY;

-- Weekly statements and work orders
ALTER TABLE public.weekly_statements DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.work_orders DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.work_order_signatures DISABLE ROW LEVEL SECURITY;

-- Client portal tables
ALTER TABLE public.client_portal_users DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.client_access DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_client_access DISABLE ROW LEVEL SECURITY;

-- PDF configuration
ALTER TABLE public.pdf_configuration DISABLE ROW LEVEL SECURITY;

-- Verification and log
SELECT
    schemaname,
    tablename,
    rowsecurity as rls_enabled
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;

-- Success message
DO $$
BEGIN
    RAISE NOTICE '✅ RLS DISABLED on all public tables for testing';
    RAISE NOTICE '⚠️  WARNING: All data is now accessible without restrictions';
    RAISE NOTICE '📝 Run enable-rls-testing.sql to restore RLS after testing';
END $$;
