-- Temporarily disable RLS on work_orders for testing purposes
-- This allows all operations without RLS restrictions

ALTER TABLE public.work_orders DISABLE ROW LEVEL SECURITY;

-- Verify RLS is disabled
SELECT 
  tablename, 
  rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public' AND tablename = 'work_orders';

