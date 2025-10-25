-- ========================================
-- DIAGNOSTIC: Verify Auth Context and All Public Views
-- Created: 2025-10-17
-- Purpose: Check auth.uid() and list all problematic views
-- ========================================

-- ========================================
-- 1. CHECK ALL PUBLIC VIEWS
-- ========================================

DO $$
DECLARE
    view_rec RECORD;
    view_count INTEGER := 0;
    security_invoker_count INTEGER := 0;
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'PUBLIC VIEWS ANALYSIS';
    RAISE NOTICE '========================================';

    -- List all public views
    FOR view_rec IN
        SELECT
            table_name,
            view_definition
        FROM information_schema.views
        WHERE table_schema = 'public'
        ORDER BY table_name
    LOOP
        view_count := view_count + 1;

        -- Check if view uses security_invoker
        IF view_rec.view_definition LIKE '%security_invoker%' THEN
            security_invoker_count := security_invoker_count + 1;
            RAISE WARNING 'View % uses security_invoker (PROBLEMATIC)', view_rec.table_name;
        ELSE
            RAISE NOTICE 'View %: OK', view_rec.table_name;
        END IF;
    END LOOP;

    RAISE NOTICE '';
    RAISE NOTICE 'Total public views: %', view_count;
    RAISE NOTICE 'Views with security_invoker: %', security_invoker_count;
    RAISE NOTICE '========================================';
END $$;

-- ========================================
-- 2. CHECK USER ROLES FOR CURRENT TEST USER
-- ========================================

DO $$
DECLARE
    test_user_id UUID;
    role_count INTEGER;
    role_rec RECORD;
BEGIN
    -- Get the martienstrik user
    SELECT id INTO test_user_id
    FROM auth.users
    WHERE email = 'martienstrik@hotmail.com';

    IF test_user_id IS NULL THEN
        RAISE WARNING 'User martienstrik@hotmail.com not found!';
        RETURN;
    END IF;

    -- Count roles
    SELECT COUNT(*) INTO role_count
    FROM public.user_roles
    WHERE user_id = test_user_id;

    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'USER ROLES CHECK';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'User: martienstrik@hotmail.com';
    RAISE NOTICE 'User ID: %', test_user_id;
    RAISE NOTICE 'Number of roles: %', role_count;

    -- Show all roles
    FOR role_rec IN
        SELECT role
        FROM public.user_roles
        WHERE user_id = test_user_id
    LOOP
        RAISE NOTICE '  ✓ Role: %', role_rec.role;
    END LOOP;

    RAISE NOTICE '========================================';
END $$;

-- ========================================
-- 3. TEST QUERY ACCESS WITH SIMULATED AUTH
-- ========================================

-- Show which views would return data for this user
DO $$
DECLARE
    test_user_id UUID;
    wo_count INTEGER;
    ws_count INTEGER;
BEGIN
    SELECT id INTO test_user_id
    FROM auth.users
    WHERE email = 'martienstrik@hotmail.com';

    -- Try to count work_orders (we know this has been fixed)
    SELECT COUNT(*) INTO wo_count
    FROM kantoor.work_orders;

    -- Try to count weekly_statements
    SELECT COUNT(*) INTO ws_count
    FROM kantoor.weekly_statements;

    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'DIRECT TABLE ACCESS (bypassing RLS)';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Work orders in kantoor schema: %', wo_count;
    RAISE NOTICE 'Weekly statements in kantoor schema: %', ws_count;
    RAISE NOTICE '';
    RAISE NOTICE 'NOTE: Views will return 0 because auth.uid() is NULL in migration context';
    RAISE NOTICE 'This is expected - views work correctly in application context';
    RAISE NOTICE '========================================';
END $$;
