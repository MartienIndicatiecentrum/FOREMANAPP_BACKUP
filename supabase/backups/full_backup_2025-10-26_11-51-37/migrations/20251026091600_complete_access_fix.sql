-- COMPLETE ACCESS FIX - Grant permissions on schema and table

-- Step 1: Grant full access to public schema for all roles
GRANT ALL ON SCHEMA public TO authenticated;
GRANT ALL ON SCHEMA public TO anon;
GRANT ALL ON SCHEMA public TO service_role;

-- Step 2: Grant USAGE on public schema
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT USAGE ON SCHEMA public TO anon;
GRANT USAGE ON SCHEMA public TO service_role;

-- Step 3: Disable RLS on work_orders and grant all permissions
ALTER TABLE IF EXISTS public.work_orders DISABLE ROW LEVEL SECURITY;

GRANT ALL PRIVILEGES ON public.work_orders TO authenticated;
GRANT ALL PRIVILEGES ON public.work_orders TO anon;
GRANT ALL PRIVILEGES ON public.work_orders TO service_role;

-- Step 4: Drop ALL policies and triggers one more time
DO $$
DECLARE
    r RECORD;
BEGIN
    -- Drop policies
    FOR r IN SELECT policyname FROM pg_policies WHERE tablename = 'work_orders' LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.work_orders', r.policyname);
        RAISE NOTICE 'Dropped policy: %', r.policyname;
    END LOOP;
    
    -- Drop triggers
    FOR r IN SELECT trigger_name FROM information_schema.triggers WHERE event_object_table = 'work_orders' LOOP
        EXECUTE format('DROP TRIGGER IF EXISTS %I ON public.work_orders CASCADE', r.trigger_name);
        RAISE NOTICE 'Dropped trigger: %', r.trigger_name;
    END LOOP;
END $$;

-- Final verification
SELECT 
    'Final state:' as info,
    tablename,
    rowsecurity as rls,
    (SELECT COUNT(*) FROM pg_policies WHERE tablename = 'work_orders') as policies,
    (SELECT COUNT(*) FROM information_schema.triggers WHERE event_object_table = 'work_orders') as triggers,
    (SELECT COUNT(*) FROM information_schema.role_table_grants WHERE table_name = 'work_orders' AND grantee IN ('authenticated', 'anon')) as grants
FROM pg_tables
WHERE schemaname = 'public' AND tablename = 'work_orders';

