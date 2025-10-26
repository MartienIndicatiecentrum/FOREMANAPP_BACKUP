-- VERIFY AND FIX - Check what's actually happening with work_orders

-- Step 1: Check what type of object work_orders is
SELECT 
    'work_orders object type:' as info,
    CASE 
        WHEN EXISTS (SELECT 1 FROM pg_tables WHERE schemaname = 'public' AND tablename = 'work_orders') 
        THEN 'TABLE'
        WHEN EXISTS (SELECT 1 FROM information_schema.views WHERE table_schema = 'public' AND table_name = 'work_orders')
        THEN 'VIEW'
        ELSE 'NOT FOUND'
    END as object_type;

-- Step 2: If it's a table, completely disable RLS and grant permissions
DO $$
DECLARE
    is_table BOOLEAN;
    r RECORD;
BEGIN
    SELECT EXISTS (
        SELECT 1 FROM pg_tables 
        WHERE schemaname = 'public' AND tablename = 'work_orders'
    ) INTO is_table;
    
    IF is_table THEN
        -- Disable RLS
        ALTER TABLE public.work_orders DISABLE ROW LEVEL SECURITY;
        RAISE NOTICE 'Disabled RLS on work_orders';
        
        -- Grant full permissions
        EXECUTE 'GRANT ALL ON public.work_orders TO authenticated';
        EXECUTE 'GRANT ALL ON public.work_orders TO anon';
        EXECUTE 'GRANT ALL ON public.work_orders TO service_role';
        RAISE NOTICE 'Granted permissions';
        
        -- Drop ALL policies
        FOR r IN 
            SELECT policyname 
            FROM pg_policies 
            WHERE schemaname = 'public' AND tablename = 'work_orders'
        LOOP
            EXECUTE format('DROP POLICY IF EXISTS %I ON public.work_orders', r.policyname);
            RAISE NOTICE 'Dropped policy: %', r.policyname;
        END LOOP;
        
        -- Drop ALL triggers
        FOR r IN 
            SELECT trigger_name 
            FROM information_schema.triggers 
            WHERE event_object_schema = 'public' AND event_object_table = 'work_orders'
        LOOP
            EXECUTE format('DROP TRIGGER IF EXISTS %I ON public.work_orders CASCADE', r.trigger_name);
            RAISE NOTICE 'Dropped trigger: %', r.trigger_name;
        END LOOP;
        
    ELSE
        RAISE NOTICE 'work_orders is not a table or does not exist';
    END IF;
END $$;

-- Step 3: Verify final state
SELECT 
    'Final verification' as info,
    (SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename = 'work_orders') as table_name,
    (SELECT rowsecurity FROM pg_tables WHERE schemaname = 'public' AND tablename = 'work_orders') as rls_enabled,
    (SELECT COUNT(*) FROM pg_policies WHERE schemaname = 'public' AND tablename = 'work_orders') as policy_count,
    (SELECT COUNT(*) FROM information_schema.triggers WHERE event_object_schema = 'public' AND event_object_table = 'work_orders') as trigger_count;

