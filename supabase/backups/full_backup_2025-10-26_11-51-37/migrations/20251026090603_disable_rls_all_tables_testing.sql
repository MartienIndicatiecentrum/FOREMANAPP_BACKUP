-- Disable RLS on key workflow tables for testing
-- This allows all operations without RLS restrictions during testing

-- Disable RLS on work_orders
ALTER TABLE public.work_orders DISABLE ROW LEVEL SECURITY;

-- Disable RLS on weekly_statements
ALTER TABLE public.weekly_statements DISABLE ROW LEVEL SECURITY;

-- Disable RLS on timesheets
ALTER TABLE public.timesheets DISABLE ROW LEVEL SECURITY;

-- Disable RLS on timesheet_entries
ALTER TABLE public.timesheet_entries DISABLE ROW LEVEL SECURITY;

-- Disable RLS on overtime_hours (if it exists)
ALTER TABLE IF EXISTS public.overtime_hours DISABLE ROW LEVEL SECURITY;

-- Disable RLS on machine_usage (if it exists)
ALTER TABLE IF EXISTS public.machine_usage DISABLE ROW LEVEL SECURITY;

-- Verify RLS status on key tables
SELECT 
  tablename, 
  rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public' 
AND tablename IN ('work_orders', 'weekly_statements', 'timesheets', 'timesheet_entries', 'overtime_hours', 'machine_usage')
ORDER BY tablename;

