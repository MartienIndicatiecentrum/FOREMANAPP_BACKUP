-- ========================================
-- UNIFIED AUTH MIGRATION VERIFICATION
-- Created: 2025-10-18
-- Purpose: Verify successful migration to unified auth system
-- ========================================

-- ========================================
-- STEP 1: Check CLIENT roles
-- ========================================
-- Expected: 2 CLIENT roles (based on migration output)
SELECT
    'CLIENT Roles Count' as check_name,
    COUNT(*) as count,
    CASE
        WHEN COUNT(*) = 2 THEN '✅ PASS'
        ELSE '❌ FAIL - Expected 2'
    END as status
FROM public.user_roles
WHERE role = 'CLIENT';

-- Show CLIENT role details
SELECT
    u.email,
    ur.role,
    ur.created_at
FROM public.user_roles ur
JOIN auth.users u ON u.id = ur.user_id
WHERE ur.role = 'CLIENT'
ORDER BY u.email;

-- ========================================
-- STEP 2: Check user_client_access table
-- ========================================
-- Expected: 2 client access records
SELECT
    'Client Access Records Count' as check_name,
    COUNT(*) as count,
    CASE
        WHEN COUNT(*) = 2 THEN '✅ PASS'
        ELSE '❌ FAIL - Expected 2'
    END as status
FROM public.user_client_access;

-- Show client access details
SELECT
    u.email as user_email,
    c.name as client_name,
    uca.can_approve,
    uca.can_reject,
    uca.can_view_history,
    uca.created_at
FROM public.user_client_access uca
JOIN auth.users u ON u.id = uca.user_id
JOIN public.clients c ON c.id = uca.client_id
ORDER BY u.email, c.name;

-- ========================================
-- STEP 3: Check helper functions exist
-- ========================================
SELECT
    'Helper Functions' as check_name,
    COUNT(*) as count,
    CASE
        WHEN COUNT(*) = 2 THEN '✅ PASS'
        ELSE '❌ FAIL - Expected 2 functions'
    END as status
FROM information_schema.routines
WHERE routine_name IN ('has_client_access', 'get_user_portals')
AND routine_schema = 'public';

-- List the functions
SELECT
    routine_name,
    routine_type,
    data_type as return_type
FROM information_schema.routines
WHERE routine_name IN ('has_client_access', 'get_user_portals')
AND routine_schema = 'public'
ORDER BY routine_name;

-- ========================================
-- STEP 4: Test get_user_portals function
-- ========================================
-- Get a sample CLIENT user ID
DO $$
DECLARE
    sample_user_id UUID;
BEGIN
    -- Get first CLIENT user
    SELECT user_id INTO sample_user_id
    FROM public.user_roles
    WHERE role = 'CLIENT'
    LIMIT 1;

    IF sample_user_id IS NOT NULL THEN
        RAISE NOTICE 'Testing get_user_portals with user_id: %', sample_user_id;

        -- Test the function
        RAISE NOTICE 'Available portals:';
        FOR rec IN
            SELECT * FROM public.get_user_portals(sample_user_id)
        LOOP
            RAISE NOTICE '  Portal: % | Route: % | Display: % | Icon: %',
                rec.portal, rec.route, rec.display_name, rec.icon;
        END LOOP;
    ELSE
        RAISE NOTICE '⚠️ No CLIENT users found to test';
    END IF;
END $$;

-- Manual test - replace with actual user ID if needed
-- SELECT * FROM public.get_user_portals('YOUR-USER-ID-HERE');

-- ========================================
-- STEP 5: Verify work_orders view updated
-- ========================================
SELECT
    'work_orders View' as check_name,
    CASE
        WHEN EXISTS (
            SELECT 1 FROM information_schema.views
            WHERE table_schema = 'public' AND table_name = 'work_orders'
        ) THEN '✅ PASS - View exists'
        ELSE '❌ FAIL - View missing'
    END as status;

-- Check view definition includes unified auth
SELECT
    'work_orders View Uses Unified Auth' as check_name,
    CASE
        WHEN view_definition LIKE '%user_client_access%'
        AND view_definition LIKE '%user_roles%'
        THEN '✅ PASS - Uses unified auth tables'
        ELSE '❌ FAIL - Still using old auth'
    END as status
FROM information_schema.views
WHERE table_schema = 'public' AND table_name = 'work_orders';

-- ========================================
-- STEP 6: Compare old vs new counts
-- ========================================
SELECT
    'Data Migration Verification' as check_name,
    (SELECT COUNT(*) FROM public.client_portal_users) as old_client_users,
    (SELECT COUNT(*) FROM public.user_roles WHERE role = 'CLIENT') as new_client_roles,
    (SELECT COUNT(*) FROM public.client_access) as old_client_access,
    (SELECT COUNT(*) FROM public.user_client_access) as new_client_access,
    CASE
        WHEN (SELECT COUNT(*) FROM public.client_portal_users) =
             (SELECT COUNT(*) FROM public.user_roles WHERE role = 'CLIENT')
        AND (SELECT COUNT(*) FROM public.client_access) =
            (SELECT COUNT(*) FROM public.user_client_access)
        THEN '✅ PASS - All data migrated'
        ELSE '❌ FAIL - Data count mismatch'
    END as migration_status;

-- ========================================
-- STEP 7: Check all user roles
-- ========================================
-- Show all users and their roles
SELECT
    u.email,
    array_agg(ur.role ORDER BY ur.role) as roles,
    COUNT(ur.role) as role_count
FROM auth.users u
LEFT JOIN public.user_roles ur ON ur.user_id = u.id
GROUP BY u.id, u.email
ORDER BY u.email;

-- ========================================
-- STEP 8: Verify role constraint
-- ========================================
SELECT
    'Role Constraint' as check_name,
    constraint_name,
    check_clause,
    CASE
        WHEN check_clause LIKE '%CLIENT%' THEN '✅ PASS - CLIENT role included'
        ELSE '❌ FAIL - CLIENT role missing'
    END as status
FROM information_schema.check_constraints
WHERE constraint_name = 'user_roles_role_check';

-- ========================================
-- SUMMARY
-- ========================================
DO $$
DECLARE
    client_roles_count INTEGER;
    client_access_count INTEGER;
    old_users_count INTEGER;
    old_access_count INTEGER;
    functions_count INTEGER;
    view_exists BOOLEAN;
BEGIN
    -- Get counts
    SELECT COUNT(*) INTO client_roles_count FROM public.user_roles WHERE role = 'CLIENT';
    SELECT COUNT(*) INTO client_access_count FROM public.user_client_access;
    SELECT COUNT(*) INTO old_users_count FROM public.client_portal_users;
    SELECT COUNT(*) INTO old_access_count FROM public.client_access;
    SELECT COUNT(*) INTO functions_count
    FROM information_schema.routines
    WHERE routine_name IN ('has_client_access', 'get_user_portals');

    SELECT EXISTS (
        SELECT 1 FROM information_schema.views
        WHERE table_schema = 'public' AND table_name = 'work_orders'
    ) INTO view_exists;

    RAISE NOTICE '========================================';
    RAISE NOTICE 'UNIFIED AUTH MIGRATION VERIFICATION';
    RAISE NOTICE '========================================';
    RAISE NOTICE '';
    RAISE NOTICE 'Migration Counts:';
    RAISE NOTICE '  Original client portal users: %', old_users_count;
    RAISE NOTICE '  Migrated CLIENT roles: %', client_roles_count;
    RAISE NOTICE '  Original client access records: %', old_access_count;
    RAISE NOTICE '  Migrated client access records: %', client_access_count;
    RAISE NOTICE '';
    RAISE NOTICE 'System Components:';
    RAISE NOTICE '  Helper functions created: %', functions_count;
    RAISE NOTICE '  work_orders view updated: %', view_exists;
    RAISE NOTICE '';
    RAISE NOTICE 'Status:';

    IF client_roles_count = old_users_count
       AND client_access_count = old_access_count
       AND functions_count = 2
       AND view_exists THEN
        RAISE NOTICE '  ✅ MIGRATION SUCCESSFUL';
        RAISE NOTICE '  ✅ All data migrated correctly';
        RAISE NOTICE '  ✅ All components created';
    ELSE
        RAISE NOTICE '  ⚠️ VERIFICATION WARNINGS:';
        IF client_roles_count != old_users_count THEN
            RAISE WARNING '  ❌ CLIENT roles count (%) does not match old users (%)',
                client_roles_count, old_users_count;
        END IF;
        IF client_access_count != old_access_count THEN
            RAISE WARNING '  ❌ Client access count (%) does not match old access (%)',
                client_access_count, old_access_count;
        END IF;
        IF functions_count != 2 THEN
            RAISE WARNING '  ❌ Expected 2 helper functions, found %', functions_count;
        END IF;
        IF NOT view_exists THEN
            RAISE WARNING '  ❌ work_orders view not found';
        END IF;
    END IF;

    RAISE NOTICE '========================================';
END $$;
