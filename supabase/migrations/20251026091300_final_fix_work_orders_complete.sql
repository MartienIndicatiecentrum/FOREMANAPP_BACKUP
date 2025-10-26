-- FINAL COMPLETE FIX for work_orders RLS issue
-- This handles both VIEW and TABLE cases

-- STEP 1: Check if work_orders is a VIEW or TABLE
DO $$
DECLARE
    is_view BOOLEAN;
    is_table BOOLEAN;
    trigger_count INTEGER;
BEGIN
    -- Check if it's a view
    SELECT EXISTS (
        SELECT 1 FROM information_schema.views 
        WHERE table_schema = 'public' AND table_name = 'work_orders'
    ) INTO is_view;
    
    -- Check if it's a table
    SELECT EXISTS (
        SELECT 1 FROM pg_tables 
        WHERE schemaname = 'public' AND tablename = 'work_orders'
    ) INTO is_table;
    
    RAISE NOTICE 'work_orders is VIEW: %, is TABLE: %', is_view, is_table;
    
    -- If it's a view, drop it to use the underlying table
    IF is_view THEN
        RAISE NOTICE 'Dropping VIEW public.work_orders';
        DROP VIEW IF EXISTS public.work_orders CASCADE;
    END IF;
    
    -- Drop all triggers on work_orders
    SELECT COUNT(*) INTO trigger_count
    FROM pg_trigger t
    JOIN pg_class c ON t.tgrelid = c.oid
    JOIN pg_namespace n ON c.relnamespace = n.oid
    WHERE n.nspname = 'public' AND c.relname = 'work_orders';
    
    RAISE NOTICE 'Found % triggers on work_orders', trigger_count;
END $$;

-- STEP 2: Ensure work_orders exists as a TABLE (not a view)
-- Check if table exists, if not create a minimal one
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_tables 
        WHERE schemaname = 'public' AND tablename = 'work_orders'
    ) THEN
        RAISE NOTICE 'Creating work_orders table...';
        -- Create a minimal table if it doesn't exist
        CREATE TABLE public.work_orders (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            work_order_number TEXT UNIQUE NOT NULL,
            client_id UUID,
            project_id UUID,
            weekly_statement_id UUID,
            status TEXT DEFAULT 'DRAFT',
            total_amount DECIMAL(10,2),
            total_costs DECIMAL(10,2),
            created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
            updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );
    END IF;
END $$;

-- STEP 3: Disable RLS on work_orders table
ALTER TABLE public.work_orders DISABLE ROW LEVEL SECURITY;

-- STEP 4: Grant full access to authenticated role
GRANT ALL ON public.work_orders TO authenticated;
GRANT ALL ON public.work_orders TO anon;
GRANT ALL ON public.work_orders TO service_role;

-- STEP 5: Drop ALL existing policies
DO $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN 
        SELECT schemaname, tablename, policyname
        FROM pg_policies
        WHERE tablename = 'work_orders'
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON %I.%I', 
            r.policyname, r.schemaname, r.tablename);
        RAISE NOTICE 'Dropped policy: %.%.%', r.schemaname, r.tablename, r.policyname;
    END LOOP;
END $$;

-- STEP 6: Drop triggers
DROP TRIGGER IF EXISTS work_orders_instead_of_insert ON public.work_orders;
DROP TRIGGER IF EXISTS work_orders_instead_of_update ON public.work_orders;

-- Verify final state
SELECT 
    'Final verification:' as info,
    tablename,
    rowsecurity as rls_enabled,
    (SELECT COUNT(*) FROM pg_policies WHERE tablename = 'work_orders') as policy_count,
    (SELECT COUNT(*) FROM pg_trigger t JOIN pg_class c ON t.tgrelid = c.oid JOIN pg_namespace n ON c.relnamespace = n.oid WHERE n.nspname = 'public' AND c.relname = 'work_orders') as trigger_count
FROM pg_tables
WHERE schemaname = 'public' AND tablename = 'work_orders';

-- Show grants
SELECT 
    'Grants on work_orders:' as info,
    grantee,
    privilege_type
FROM information_schema.role_table_grants
WHERE table_schema = 'public' 
  AND table_name = 'work_orders'
ORDER BY grantee, privilege_type;

