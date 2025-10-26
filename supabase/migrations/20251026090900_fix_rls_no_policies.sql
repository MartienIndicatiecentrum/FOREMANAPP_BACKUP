-- Fix the issue where RLS is enabled but no policies exist
-- When RLS is enabled with no policies, PostgreSQL blocks ALL access

-- STEP 1: Disable RLS on work_orders (if it's a table)
ALTER TABLE IF EXISTS public.work_orders DISABLE ROW LEVEL SECURITY;

-- STEP 2: Disable RLS on weekly_statements
ALTER TABLE IF EXISTS public.weekly_statements DISABLE ROW LEVEL SECURITY;

-- STEP 3: Disable RLS on timesheets
ALTER TABLE IF EXISTS public.timesheets DISABLE ROW LEVEL SECURITY;

-- STEP 4: Disable RLS on timesheet_entries
ALTER TABLE IF EXISTS public.timesheet_entries DISABLE ROW LEVEL SECURITY;

-- STEP 5: Check if work_orders is a view or table
DO $$
DECLARE
    is_view BOOLEAN;
BEGIN
    -- Check if it's a view
    SELECT EXISTS (
        SELECT 1 
        FROM information_schema.views 
        WHERE table_schema = 'public' 
        AND table_name = 'work_orders'
    ) INTO is_view;
    
    IF is_view THEN
        RAISE NOTICE 'work_orders is a VIEW, not a table';
        RAISE NOTICE 'Views don''t have RLS - checking underlying table...';
        
        -- Get the definition to see what table it references
        PERFORM pg_get_viewdef('public.work_orders', true);
    ELSE
        RAISE NOTICE 'work_orders is a TABLE';
        -- RLS already disabled above
    END IF;
END $$;

-- STEP 6: Create permissive policies to allow ALL operations
-- This is needed because when RLS is enabled, PostgreSQL blocks access if no policies match
-- Disabling RLS might be cached, so we add permissive policies instead

CREATE POLICY "Allow all operations on work_orders" ON public.work_orders
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

CREATE POLICY "Allow all operations on weekly_statements" ON public.weekly_statements
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

CREATE POLICY "Allow all operations on timesheets" ON public.timesheets
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

CREATE POLICY "Allow all operations on timesheet_entries" ON public.timesheet_entries
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- Verify final state
SELECT 
  'RLS status:' as info,
  CASE WHEN table_type = 'BASE TABLE' THEN 'Table' ELSE 'View' END as object_type,
  tablename,
  rowsecurity
FROM (
  SELECT 'BASE TABLE' as table_type, tablename, rowsecurity
  FROM pg_tables
  WHERE schemaname = 'public' AND tablename = 'work_orders'
  UNION ALL
  SELECT 'VIEW' as table_type, table_name as tablename, NULL as rowsecurity
  FROM information_schema.views
  WHERE table_schema = 'public' AND table_name = 'work_orders'
) AS combined
ORDER BY tablename;

-- Check kantoor.work_orders RLS status
SELECT 
  'kantoor.work_orders RLS status:' as info,
  tablename,
  rowsecurity
FROM pg_tables
WHERE schemaname = 'kantoor' AND tablename = 'work_orders';

