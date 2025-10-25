-- Check and fix RLS policies for overtime_hours table
-- Sometimes missing RLS policies can cause schema cache issues

-- First, let's check if RLS is enabled
SELECT schemaname, tablename, rowsecurity 
FROM pg_tables 
WHERE tablename = 'overtime_hours' AND schemaname = 'public';

-- Disable RLS temporarily to see if that's the issue
ALTER TABLE public.overtime_hours DISABLE ROW LEVEL SECURITY;

-- Grant all necessary permissions
GRANT ALL ON public.overtime_hours TO anon;
GRANT ALL ON public.overtime_hours TO authenticated;
GRANT ALL ON public.overtime_hours TO service_role;

-- Create a simple RLS policy that allows everything (for testing)
CREATE POLICY "Allow all operations on overtime_hours" ON public.overtime_hours
FOR ALL TO anon, authenticated, service_role
USING (true)
WITH CHECK (true);

-- Re-enable RLS
ALTER TABLE public.overtime_hours ENABLE ROW LEVEL SECURITY;
