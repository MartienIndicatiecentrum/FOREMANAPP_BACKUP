-- Disable RLS on ALL tables for testing purposes
-- This allows complete testing without any RLS restrictions

-- Get all tables in public schema
DO $$
DECLARE
    table_record RECORD;
BEGIN
    -- Loop through all tables in public schema
    FOR table_record IN
        SELECT tablename 
        FROM pg_tables 
        WHERE schemaname = 'public'
        ORDER BY tablename
    LOOP
        -- Try to disable RLS on each table
        BEGIN
            EXECUTE format('ALTER TABLE public.%I DISABLE ROW LEVEL SECURITY', table_record.tablename);
            RAISE NOTICE 'Disabled RLS on: %', table_record.tablename;
        EXCEPTION WHEN OTHERS THEN
            RAISE NOTICE 'Could not disable RLS on: % (Error: %)', table_record.tablename, SQLERRM;
        END;
    END LOOP;
END $$;

-- Verify RLS status on all tables
SELECT 
  tablename, 
  rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public'
ORDER BY tablename;

-- Show summary
SELECT 
  COUNT(*) FILTER (WHERE rowsecurity = false) as rls_disabled,
  COUNT(*) FILTER (WHERE rowsecurity = true) as rls_enabled,
  COUNT(*) as total_tables
FROM pg_tables 
WHERE schemaname = 'public';

