-- ========================================
-- TEST: Work Orders View Access with Authenticated User Context
-- Created: 2025-10-17
-- Purpose: Test if view returns data when accessed as authenticated user
-- ========================================

DO $$
DECLARE
    test_user_id UUID;
    view_count INTEGER;
    direct_count INTEGER;
BEGIN
    -- Get an actual OFFICE user
    SELECT user_id INTO test_user_id
    FROM public.user_roles
    WHERE role = 'OFFICE'
    LIMIT 1;

    IF test_user_id IS NULL THEN
        RAISE EXCEPTION 'No OFFICE user found - cannot test view access';
    END IF;

    -- Count records in kantoor.work_orders (direct access)
    SELECT COUNT(*) INTO direct_count FROM kantoor.work_orders;

    -- Try to count records in public view as if we were the authenticated user
    -- NOTE: This won't actually set auth.uid() in migration context
    SELECT COUNT(*) INTO view_count FROM public.work_orders;

    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'WORK ORDERS VIEW ACCESS TEST';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Test user ID: %', test_user_id;
    RAISE NOTICE 'Records in kantoor.work_orders (direct): %', direct_count;
    RAISE NOTICE 'Records in public.work_orders (view): %', view_count;
    RAISE NOTICE '';

    IF view_count = 0 AND direct_count > 0 THEN
        RAISE WARNING 'View returns 0 records but table has % records!', direct_count;
        RAISE WARNING 'This is because auth.uid() is NULL in migration context.';
        RAISE WARNING 'The view requires authenticated user context to work.';
        RAISE NOTICE 'Solution: Test from application with logged-in user.';
    ELSIF view_count > 0 THEN
        RAISE NOTICE '✓ View returns % records successfully', view_count;
    END IF;

    RAISE NOTICE '========================================';
END $$;

-- Show the current view definition for reference
SELECT
    'Current work_orders view WHERE clause:' as info,
    pg_get_viewdef('public.work_orders', true) as view_definition;
