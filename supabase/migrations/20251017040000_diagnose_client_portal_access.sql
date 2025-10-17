-- ========================================
-- DIAGNOSTIC: Client Portal Work Order Access
-- Created: 2025-10-17
-- Purpose: Investigate why work orders are not visible in client portal
-- ========================================

DO $$
DECLARE
    test_user_id UUID;
    client_portal_user_record RECORD;
    work_order_record RECORD;
    client_access_count INTEGER;
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'CLIENT PORTAL ACCESS DIAGNOSTIC';
    RAISE NOTICE '========================================';

    -- Get the test user
    SELECT id INTO test_user_id
    FROM auth.users
    WHERE email = 'martienstrik@hotmail.com';

    RAISE NOTICE 'Test user ID: %', test_user_id;
    RAISE NOTICE '';

    -- ========================================
    -- 1. CHECK CLIENT PORTAL USER RECORD
    -- ========================================

    SELECT * INTO client_portal_user_record
    FROM client_portal_users
    WHERE auth_user_id = test_user_id;

    IF client_portal_user_record IS NULL THEN
        RAISE WARNING '❌ No client_portal_users record found for this user!';
        RAISE NOTICE 'This user cannot access the client portal.';
        RAISE NOTICE 'Solution: Create client_portal_users record';
    ELSE
        RAISE NOTICE '✓ Client portal user found:';
        RAISE NOTICE '  ID: %', client_portal_user_record.id;
        RAISE NOTICE '  Email: %', client_portal_user_record.email;
    END IF;

    RAISE NOTICE '';

    -- ========================================
    -- 2. CHECK CLIENT ACCESS RECORDS
    -- ========================================

    IF client_portal_user_record IS NOT NULL THEN
        SELECT COUNT(*) INTO client_access_count
        FROM client_access
        WHERE client_portal_user_id = client_portal_user_record.id;

        RAISE NOTICE 'Client access records: %', client_access_count;

        IF client_access_count = 0 THEN
            RAISE WARNING '❌ No client_access records found!';
            RAISE NOTICE 'This user has no clients assigned.';
            RAISE NOTICE 'Solution: Create client_access records';
        ELSE
            RAISE NOTICE '✓ Client access records found:';
            FOR client_access_count IN
                SELECT ca.client_id, c.name as client_name
                FROM client_access ca
                JOIN clients c ON c.id = ca.client_id
                WHERE ca.client_portal_user_id = client_portal_user_record.id
            LOOP
                RAISE NOTICE '  - Client ID: %, Name: %', client_access_count.client_id, client_access_count.client_name;
            END LOOP;
        END IF;
    END IF;

    RAISE NOTICE '';

    -- ========================================
    -- 3. CHECK WORK ORDER CLIENT IDS
    -- ========================================

    RAISE NOTICE 'Work orders in database:';
    FOR work_order_record IN
        SELECT wo.id, wo.work_order_number, wo.client_id, c.name as client_name, wo.status
        FROM work_orders wo
        JOIN clients c ON c.id = wo.client_id
    LOOP
        RAISE NOTICE '  - WO: %, Client ID: %, Client: %, Status: %',
            work_order_record.work_order_number,
            work_order_record.client_id,
            work_order_record.client_name,
            work_order_record.status;
    END LOOP;

    RAISE NOTICE '';

    -- ========================================
    -- 4. CHECK IF CLIENT ACCESS MATCHES WORK ORDER
    -- ========================================

    IF client_portal_user_record IS NOT NULL THEN
        RAISE NOTICE 'Checking if user can access work orders:';

        FOR work_order_record IN
            SELECT wo.work_order_number, wo.client_id, c.name as client_name,
                   EXISTS (
                       SELECT 1 FROM client_access ca
                       WHERE ca.client_portal_user_id = client_portal_user_record.id
                       AND ca.client_id = wo.client_id
                   ) as has_access
            FROM work_orders wo
            JOIN clients c ON c.id = wo.client_id
        LOOP
            IF work_order_record.has_access THEN
                RAISE NOTICE '  ✓ Can access WO % (Client: %)',
                    work_order_record.work_order_number,
                    work_order_record.client_name;
            ELSE
                RAISE WARNING '  ❌ Cannot access WO % (Client: %) - No client_access record',
                    work_order_record.work_order_number,
                    work_order_record.client_name;
            END IF;
        END LOOP;
    END IF;

    RAISE NOTICE '';

    -- ========================================
    -- 5. TEST VIEW FILTERING
    -- ========================================

    RAISE NOTICE 'Testing public.work_orders view filtering:';
    RAISE NOTICE 'Note: This test runs as superuser, not as the client portal user';
    RAISE NOTICE 'The view requires auth.uid() which is NULL in migration context';

    -- Show the view definition
    RAISE NOTICE '';
    RAISE NOTICE 'Current view WHERE clause should check:';
    RAISE NOTICE '1. auth.uid() IS NOT NULL';
    RAISE NOTICE '2. User has OFFICE/ADMIN role OR';
    RAISE NOTICE '3. User has client_access for the work order client_id';

    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'DIAGNOSTIC COMPLETE';
    RAISE NOTICE '========================================';
END $$;

-- ========================================
-- END OF DIAGNOSTIC
-- ========================================
