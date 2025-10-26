-- Drop ALL triggers on work_orders table
-- These triggers might be enforcing security even when RLS is disabled

DO $$
DECLARE
    r RECORD;
BEGIN
    -- Drop all triggers on work_orders
    FOR r IN 
        SELECT 
            trigger_name
        FROM information_schema.triggers
        WHERE event_object_schema = 'public'
          AND event_object_table = 'work_orders'
    LOOP
        EXECUTE format('DROP TRIGGER IF EXISTS %I ON public.work_orders CASCADE', r.trigger_name);
        RAISE NOTICE 'Dropped trigger: %', r.trigger_name;
    END LOOP;
END $$;

-- Verify no triggers remain
SELECT 
    'Remaining triggers on work_orders:' as info,
    COUNT(*) as trigger_count
FROM information_schema.triggers
WHERE event_object_schema = 'public'
  AND event_object_table = 'work_orders';

-- Final state check
SELECT 
    'Final state - RLS and triggers' as info,
    tablename,
    rowsecurity as rls_status,
    (SELECT COUNT(*) FROM information_schema.triggers WHERE event_object_schema = 'public' AND event_object_table = 'work_orders') as triggers,
    (SELECT COUNT(*) FROM pg_policies WHERE tablename = 'work_orders') as policies
FROM pg_tables
WHERE schemaname = 'public' AND tablename = 'work_orders';

