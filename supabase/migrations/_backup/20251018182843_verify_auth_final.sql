-- ========================================
-- UNIFIED AUTH MIGRATION VERIFICATION
-- Created: 2025-10-18
-- Purpose: Verify successful migration to unified auth system
-- ========================================

DO $$
DECLARE
    client_roles_count INTEGER;
    client_access_count INTEGER;
    old_users_count INTEGER;
    old_access_count INTEGER;
    functions_count INTEGER;
    view_exists BOOLEAN;
    sample_user_id UUID;
    rec RECORD;
BEGIN
    -- Get counts
    SELECT COUNT(*) INTO client_roles_count FROM public.user_roles WHERE role = 'CLIENT';
    SELECT COUNT(*) INTO client_access_count FROM public.user_client_access;
    SELECT COUNT(*) INTO old_users_count FROM public.client_portal_users;
    SELECT COUNT(*) INTO old_access_count FROM public.client_access;
    SELECT COUNT(*) INTO functions_count
    FROM information_schema.routines
    WHERE routine_name IN ('has_client_access', 'get_user_portals')
    AND routine_schema = 'public';

    SELECT EXISTS (
        SELECT 1 FROM information_schema.views
        WHERE table_schema = 'public' AND table_name = 'work_orders'
    ) INTO view_exists;

    RAISE NOTICE '========================================';
    RAISE NOTICE 'UNIFIED AUTH MIGRATION VERIFICATION';
    RAISE NOTICE '========================================';
    RAISE NOTICE '';

    -- STEP 1: CLIENT Roles
    RAISE NOTICE 'STEP 1: CLIENT Roles';
    RAISE NOTICE '  Expected: 2 CLIENT roles';
    RAISE NOTICE '  Found: % CLIENT roles', client_roles_count;
    IF client_roles_count = 2 THEN
        RAISE NOTICE '  Status: PASS';
    ELSE
        RAISE NOTICE '  Status: FAIL';
    END IF;
    RAISE NOTICE '';

    -- Show CLIENT role details
    RAISE NOTICE 'CLIENT Role Details:';
    FOR rec IN
        SELECT u.email, ur.role, ur.created_at
        FROM public.user_roles ur
        JOIN auth.users u ON u.id = ur.user_id
        WHERE ur.role = 'CLIENT'
        ORDER BY u.email
    LOOP
        RAISE NOTICE '  - Email: % | Role: % | Created: %', rec.email, rec.role, rec.created_at;
    END LOOP;
    RAISE NOTICE '';

    -- STEP 2: Client Access Records
    RAISE NOTICE 'STEP 2: Client Access Records';
    RAISE NOTICE '  Expected: 2 client access records';
    RAISE NOTICE '  Found: % client access records', client_access_count;
    IF client_access_count = 2 THEN
        RAISE NOTICE '  Status: PASS';
    ELSE
        RAISE NOTICE '  Status: FAIL';
    END IF;
    RAISE NOTICE '';

    -- Show client access details
    RAISE NOTICE 'Client Access Details:';
    FOR rec IN
        SELECT u.email as user_email, c.name as client_name,
               uca.can_approve, uca.can_reject, uca.can_view_history
        FROM public.user_client_access uca
        JOIN auth.users u ON u.id = uca.user_id
        JOIN public.clients c ON c.id = uca.client_id
        ORDER BY u.email, c.name
    LOOP
        RAISE NOTICE '  - User: % | Client: % | Approve: % | Reject: % | View: %',
            rec.user_email, rec.client_name, rec.can_approve, rec.can_reject, rec.can_view_history;
    END LOOP;
    RAISE NOTICE '';

    -- STEP 3: Helper Functions
    RAISE NOTICE 'STEP 3: Helper Functions';
    RAISE NOTICE '  Expected: 2 helper functions';
    RAISE NOTICE '  Found: % functions', functions_count;
    IF functions_count = 2 THEN
        RAISE NOTICE '  Status: PASS';
    ELSE
        RAISE NOTICE '  Status: FAIL';
    END IF;
    RAISE NOTICE '';

    -- STEP 4: Test get_user_portals function
    RAISE NOTICE 'STEP 4: Test get_user_portals Function';
    SELECT user_id INTO sample_user_id
    FROM public.user_roles
    WHERE role = 'CLIENT'
    LIMIT 1;

    IF sample_user_id IS NOT NULL THEN
        RAISE NOTICE '  Testing with user_id: %', sample_user_id;
        RAISE NOTICE '  Available portals:';
        FOR rec IN
            SELECT * FROM public.get_user_portals(sample_user_id)
        LOOP
            RAISE NOTICE '    - Portal: % | Route: % | Display: % | Icon: %',
                rec.portal, rec.route, rec.display_name, rec.icon;
        END LOOP;
    ELSE
        RAISE NOTICE '  WARNING: No CLIENT users found to test';
    END IF;
    RAISE NOTICE '';

    -- STEP 5: work_orders View
    RAISE NOTICE 'STEP 5: work_orders View';
    RAISE NOTICE '  View exists: %', view_exists;
    IF view_exists THEN
        RAISE NOTICE '  Status: PASS';
    ELSE
        RAISE NOTICE '  Status: FAIL';
    END IF;
    RAISE NOTICE '';

    -- STEP 6: All Users and Roles
    RAISE NOTICE 'STEP 6: All Users and Their Roles';
    FOR rec IN
        SELECT u.email, array_agg(ur.role ORDER BY ur.role) as roles
        FROM auth.users u
        LEFT JOIN public.user_roles ur ON ur.user_id = u.id
        GROUP BY u.id, u.email
        ORDER BY u.email
    LOOP
        RAISE NOTICE '  - Email: % | Roles: %', rec.email, rec.roles;
    END LOOP;
    RAISE NOTICE '';

    -- SUMMARY
    RAISE NOTICE '========================================';
    RAISE NOTICE 'SUMMARY';
    RAISE NOTICE '========================================';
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

    IF client_roles_count = old_users_count
       AND client_access_count = old_access_count
       AND functions_count = 2
       AND view_exists THEN
        RAISE NOTICE 'OVERALL STATUS: MIGRATION SUCCESSFUL';
        RAISE NOTICE '  - All data migrated correctly';
        RAISE NOTICE '  - All components created';
    ELSE
        RAISE NOTICE 'OVERALL STATUS: VERIFICATION WARNINGS FOUND';
        IF client_roles_count != old_users_count THEN
            RAISE WARNING 'CLIENT roles count (%) does not match old users (%)',
                client_roles_count, old_users_count;
        END IF;
        IF client_access_count != old_access_count THEN
            RAISE WARNING 'Client access count (%) does not match old access (%)',
                client_access_count, old_access_count;
        END IF;
        IF functions_count != 2 THEN
            RAISE WARNING 'Expected 2 helper functions, found %', functions_count;
        END IF;
        IF NOT view_exists THEN
            RAISE WARNING 'work_orders view not found';
        END IF;
    END IF;

    RAISE NOTICE '========================================';
END $$;
