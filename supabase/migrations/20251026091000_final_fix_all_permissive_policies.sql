-- FINAL FIX: Create permissive policies on ALL tables to allow everything for testing
-- Drop any existing restrictive policies first, then add permissive ones

-- Drop all existing policies
DROP POLICY IF EXISTS "Allow all operations on work_orders" ON public.work_orders;
DROP POLICY IF EXISTS "Allow all operations on weekly_statements" ON public.weekly_statements;
DROP POLICY IF EXISTS "Allow all operations on timesheets" ON public.timesheets;
DROP POLICY IF EXISTS "Allow all operations on timesheet_entries" ON public.timesheet_entries;
DROP POLICY IF EXISTS "Allow all operations" ON public.work_orders;
DROP POLICY IF EXISTS "Allow all operations" ON public.weekly_statements;
DROP POLICY IF EXISTS "Allow all operations" ON public.timesheets;
DROP POLICY IF EXISTS "Allow all operations" ON public.timesheet_entries;
DROP POLICY IF EXISTS "Allow all operations" ON public.staff;
DROP POLICY IF EXISTS "Allow all operations" ON public.projects;
DROP POLICY IF EXISTS "Allow all operations" ON public.clients;
DROP POLICY IF EXISTS "Allow all operations" ON public.locations;
DROP POLICY IF EXISTS "Allow all operations" ON public.machines;
DROP POLICY IF EXISTS "Allow all operations" ON public.functions;
DROP POLICY IF EXISTS "Allow all operations" ON public.rate_cards;
DROP POLICY IF EXISTS "Allow all operations" ON public.rates;
DROP POLICY IF EXISTS "Allow all operations" ON public.overtime_hours;

-- Now create permissive policies with explicit permissions for authenticated users
CREATE POLICY "Allow all authenticated users all operations on work_orders"
ON public.work_orders
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

CREATE POLICY "Allow all authenticated users all operations on weekly_statements"
ON public.weekly_statements
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

CREATE POLICY "Allow all authenticated users all operations on timesheets"
ON public.timesheets
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

CREATE POLICY "Allow all authenticated users all operations on timesheet_entries"
ON public.timesheet_entries
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

CREATE POLICY "Allow all authenticated users all operations on staff"
ON public.staff
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

CREATE POLICY "Allow all authenticated users all operations on projects"
ON public.projects
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

CREATE POLICY "Allow all authenticated users all operations on clients"
ON public.clients
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

CREATE POLICY "Allow all authenticated users all operations on locations"
ON public.locations
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

CREATE POLICY "Allow all authenticated users all operations on machines"
ON public.machines
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

CREATE POLICY "Allow all authenticated users all operations on functions"
ON public.functions
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- Verify policies were created
SELECT 
  'Created policies:' as info,
  schemaname,
  tablename,
  policyname,
  cmd
FROM pg_policies
WHERE schemaname = 'public'
ORDER BY tablename, policyname;

-- Final check: verify RLS and policy count per table
SELECT 
  t.tablename,
  t.rowsecurity,
  COUNT(p.policyname) as policy_count
FROM pg_tables t
LEFT JOIN pg_policies p ON t.tablename = p.tablename AND t.schemaname = p.schemaname
WHERE t.schemaname = 'public'
  AND t.tablename IN ('work_orders', 'weekly_statements', 'timesheets', 'timesheet_entries')
GROUP BY t.tablename, t.rowsecurity
ORDER BY t.tablename;

