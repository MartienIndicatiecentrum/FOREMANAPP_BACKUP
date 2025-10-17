-- ========================================
-- MIGRATION: Setup Client Portal Test User
-- Created: 2025-10-17
-- Purpose: Create client_portal_users record and client_access for martienstrik@hotmail.com
-- ========================================

DO $$
DECLARE
    admin_user_id UUID;
    test_client_id UUID;
    portal_user_id UUID;  -- Renamed to avoid ambiguity
    client_name TEXT;
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'SETUP CLIENT PORTAL TEST USER';
    RAISE NOTICE '========================================';

    -- Get the admin user ID
    SELECT id INTO admin_user_id
    FROM auth.users
    WHERE email = 'martienstrik@hotmail.com'
    LIMIT 1;

    IF admin_user_id IS NULL THEN
        RAISE EXCEPTION 'User martienstrik@hotmail.com not found in auth.users';
    END IF;

    RAISE NOTICE 'Admin user ID: %', admin_user_id;
    RAISE NOTICE '';

    -- ========================================
    -- 1. FIND OR CREATE A TEST CLIENT
    -- ========================================

    -- Try to find the first existing client
    SELECT id, name INTO test_client_id, client_name
    FROM clients
    LIMIT 1;

    IF test_client_id IS NULL THEN
        RAISE NOTICE 'No clients found, creating test client...';

        -- Create a test client
        INSERT INTO clients (
            name,
            contact_name,
            contact_email,
            contact_phone,
            address,
            city,
            postal_code,
            country,
            btw_percentage
        )
        VALUES (
            'Test Client BV',
            'Test Contact',
            'test@testclient.nl',
            '+31612345678',
            'Teststraat 1',
            'Amsterdam',
            '1000AA',
            'Nederland',
            21.0
        )
        RETURNING id, name INTO test_client_id, client_name;

        RAISE NOTICE '✓ Created test client: % (ID: %)', client_name, test_client_id;
    ELSE
        RAISE NOTICE '✓ Using existing client: % (ID: %)', client_name, test_client_id;
    END IF;

    RAISE NOTICE '';

    -- ========================================
    -- 2. CREATE CLIENT_PORTAL_USERS RECORD
    -- ========================================

    -- Check if client_portal_users record already exists
    SELECT id INTO portal_user_id
    FROM client_portal_users
    WHERE auth_user_id = admin_user_id;

    IF portal_user_id IS NULL THEN
        RAISE NOTICE 'Creating client_portal_users record...';

        INSERT INTO client_portal_users (
            auth_user_id,
            full_name,
            email
        )
        VALUES (
            admin_user_id,
            'Martien Strik',
            'martienstrik@hotmail.com'
        )
        RETURNING id INTO portal_user_id;

        RAISE NOTICE '✓ Created client_portal_users record (ID: %)', portal_user_id;
    ELSE
        RAISE NOTICE '✓ Client_portal_users record already exists (ID: %)', portal_user_id;
    END IF;

    RAISE NOTICE '';

    -- ========================================
    -- 3. CREATE CLIENT_ACCESS RECORD
    -- ========================================

    -- Check if client_access already exists
    IF EXISTS (
        SELECT 1 FROM client_access ca
        WHERE ca.client_portal_user_id = portal_user_id
        AND ca.client_id = test_client_id
    ) THEN
        RAISE NOTICE '✓ Client_access record already exists';
    ELSE
        RAISE NOTICE 'Creating client_access record...';

        INSERT INTO client_access (
            client_portal_user_id,
            client_id
        )
        VALUES (
            portal_user_id,
            test_client_id
        );

        RAISE NOTICE '✓ Created client_access record';
        RAISE NOTICE '  User: martienstrik@hotmail.com';
        RAISE NOTICE '  Client: % (ID: %)', client_name, test_client_id;
    END IF;

    RAISE NOTICE '';

    -- ========================================
    -- 4. VERIFICATION
    -- ========================================

    RAISE NOTICE '========================================';
    RAISE NOTICE 'VERIFICATION';
    RAISE NOTICE '========================================';

    -- Show user's client access
    RAISE NOTICE 'User can now access the following clients:';
    FOR test_client_id, client_name IN
        SELECT c.id, c.name
        FROM client_access ca
        JOIN clients c ON c.id = ca.client_id
        WHERE ca.client_portal_user_id = portal_user_id
    LOOP
        RAISE NOTICE '  ✓ %', client_name;
    END LOOP;

    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'SETUP COMPLETE';
    RAISE NOTICE '========================================';
    RAISE NOTICE '';
    RAISE NOTICE 'The user martienstrik@hotmail.com can now:';
    RAISE NOTICE '1. Access the office portal (OFFICE/ADMIN roles)';
    RAISE NOTICE '2. Access the client portal (client_portal_users record)';
    RAISE NOTICE '3. View work orders for assigned clients (client_access)';
    RAISE NOTICE '';
END $$;

-- ========================================
-- SHOW FINAL STATE
-- ========================================

-- Show the complete setup
SELECT
    'USER SETUP SUMMARY' as section,
    u.email as user_email,
    cpu.id as client_portal_user_id,
    c.name as client_name,
    ca.client_id
FROM auth.users u
JOIN client_portal_users cpu ON cpu.auth_user_id = u.id
JOIN client_access ca ON ca.client_portal_user_id = cpu.id
JOIN clients c ON c.id = ca.client_id
WHERE u.email = 'martienstrik@hotmail.com';
