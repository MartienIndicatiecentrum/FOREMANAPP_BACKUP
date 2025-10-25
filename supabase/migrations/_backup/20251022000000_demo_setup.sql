-- ========================================
-- DEMO ENVIRONMENT SETUP
-- Created: 2025-10-22
-- Purpose: Setup database for E2E workflow demonstration
-- Note: RLS policies disabled for testing
-- ========================================

-- Disable RLS on all tables for testing environment
ALTER TABLE IF EXISTS public.profiles DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.user_roles DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.clients DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.staff DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.functions DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.machines DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.projects DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.locations DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.rate_cards DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.timesheets DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.timesheet_entries DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.machine_usage DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.overtime_hours DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.weekly_statements DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.work_orders DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.work_order_signatures DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.client_portal_users DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.client_access DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.user_client_access DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS kantoor.client_approvals DISABLE ROW LEVEL SECURITY;

-- Drop all existing RLS policies
DO $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN (SELECT schemaname, tablename, policyname
              FROM pg_policies
              WHERE schemaname IN ('public', 'kantoor'))
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON %I.%I',
                      r.policyname, r.schemaname, r.tablename);
    END LOOP;
END $$;

-- Comment for clarity
COMMENT ON DATABASE postgres IS 'Voormanapp Demo Database - RLS Disabled for Testing';
