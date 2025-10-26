-- COMPLETELY DISABLE RLS - the nuclear option
-- This ensures RLS is OFF and stays OFF

-- STEP 1: Disable RLS on ALL relevant tables
ALTER TABLE public.work_orders DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.weekly_statements DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.timesheets DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.timesheet_entries DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.clients DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.locations DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.machines DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.functions DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.overtime_hours DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.rate_cards DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.rates DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles DISABLE ROW LEVEL SECURITY;

-- STEP 2: Drop ALL existing policies (if any still exist)
DO $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN 
        SELECT schemaname, tablename, policyname
        FROM pg_policies
        WHERE schemaname = 'public'
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON %I.%I', 
            r.policyname, r.schemaname, r.tablename);
    END LOOP;
END $$;

-- STEP 3: Verify final state
SELECT 
    'Final state - RLS should be FALSE' as info,
    tablename, 
    rowsecurity,
    CASE WHEN rowsecurity THEN '⚠️ ENABLED' ELSE '✅ DISABLED' END as status
FROM pg_tables 
WHERE schemaname = 'public'
  AND tablename IN (
      'work_orders', 
      'weekly_statements', 
      'timesheets', 
      'timesheet_entries',
      'staff',
      'projects',
      'clients'
  )
ORDER BY tablename;

-- Show any remaining policies
SELECT 
    'Remaining policies (should be 0)' as info,
    COUNT(*) as policy_count
FROM pg_policies
WHERE schemaname = 'public';

