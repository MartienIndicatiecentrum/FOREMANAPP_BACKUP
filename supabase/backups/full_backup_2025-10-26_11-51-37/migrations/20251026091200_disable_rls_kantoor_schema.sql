-- Disable RLS on kantoor schema tables too (if they exist)

-- Check if kantoor schema exists and list tables
DO $$
DECLARE
    r RECORD;
BEGIN
    -- Try to disable RLS on kantoor.work_orders if it exists
    BEGIN
        ALTER TABLE kantoor.work_orders DISABLE ROW LEVEL SECURITY;
        RAISE NOTICE 'Disabled RLS on kantoor.work_orders';
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE 'kantoor.work_orders does not exist or RLS already disabled: %', SQLERRM;
    END;
    
    -- Drop any policies on kantoor tables
    FOR r IN 
        SELECT tablename, policyname
        FROM pg_policies
        WHERE schemaname = 'kantoor'
    LOOP
        BEGIN
            EXECUTE format('DROP POLICY IF EXISTS %I ON kantoor.%I', 
                r.policyname, r.tablename);
            RAISE NOTICE 'Dropped policy % on kantoor.%', r.policyname, r.tablename;
        EXCEPTION WHEN OTHERS THEN
            RAISE NOTICE 'Could not drop policy: %', SQLERRM;
        END;
    END LOOP;
END $$;

-- Final summary
SELECT 
    'Summary - RLS Status' as info,
    schemaname,
    tablename,
    rowsecurity
FROM pg_tables
WHERE schemaname IN ('public', 'kantoor')
  AND tablename LIKE '%work_order%'
ORDER BY schemaname, tablename;

