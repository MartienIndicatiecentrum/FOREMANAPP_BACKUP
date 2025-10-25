-- Force PostgREST schema cache refresh
-- This will trigger PostgREST to reload its schema cache

-- Method 1: Create a temporary view and drop it
CREATE OR REPLACE VIEW temp_schema_refresh AS 
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'overtime_hours' 
AND table_schema = 'public';

DROP VIEW temp_schema_refresh;

-- Method 2: Grant permissions explicitly (this often triggers cache refresh)
GRANT SELECT, INSERT, UPDATE, DELETE ON public.overtime_hours TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.overtime_hours TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.overtime_hours TO service_role;

-- Method 3: Create a simple function that references the table
CREATE OR REPLACE FUNCTION refresh_overtime_hours_cache()
RETURNS TABLE(column_name text, data_type text)
LANGUAGE sql
AS $$
  SELECT column_name, data_type 
  FROM information_schema.columns 
  WHERE table_name = 'overtime_hours' 
  AND table_schema = 'public'
  ORDER BY ordinal_position;
$$;

-- Method 4: Ensure the table is properly owned
ALTER TABLE public.overtime_hours OWNER TO postgres;
