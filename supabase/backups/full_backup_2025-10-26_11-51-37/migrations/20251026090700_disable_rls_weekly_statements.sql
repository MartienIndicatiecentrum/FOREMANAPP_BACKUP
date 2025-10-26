-- Disable RLS on weekly_statements table for testing
ALTER TABLE public.weekly_statements DISABLE ROW LEVEL SECURITY;

-- Verify RLS is disabled
SELECT 
  tablename, 
  rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public' AND tablename = 'weekly_statements';

