-- ========================================
-- MIGRATION: Complete Client Portal Test Setup
-- Created: 2025-10-17
-- Purpose: Ensure test client portal user has complete access chain
-- ========================================

DO $$
DECLARE
    test_client_id UUID;
    test_auth_user_id UUID;
    test_portal_user_id UUID;
    demo_project_id UUID;
    access_count INTEGER;
BEGIN
    -- Step 1: Get existing "Demo Klant BV" client or create it with minimal fields
    SELECT id INTO test_client_id FROM public.clients WHERE name = 'Demo Klant BV' LIMIT 1;

    IF test_client_id IS NULL THEN
        -- Create client with only required fields
        INSERT INTO public.clients (name, active, created_at, updated_at)
        VALUES ('Demo Klant BV', true, NOW(), NOW())
        RETURNING id INTO test_client_id;
    END IF;

    RAISE NOTICE 'Test client ID: %', test_client_id;

    -- Step 2: Find or create auth user for klantportaal@test.nl
    SELECT id INTO test_auth_user_id FROM auth.users WHERE email = 'klantportaal@test.nl';

    IF test_auth_user_id IS NULL THEN
        RAISE NOTICE 'Auth user not found. Please create auth user manually:';
        RAISE NOTICE '  Email: klantportaal@test.nl';
        RAISE NOTICE '  Password: klantportaal';
        RAISE NOTICE 'Then re-run this migration.';
        RETURN;
    END IF;

    RAISE NOTICE 'Test auth user ID: %', test_auth_user_id;

    -- Step 3: Create or update client portal user
    INSERT INTO kantoor.client_portal_users (
        auth_user_id,
        email,
        full_name,
        phone,
        job_title,
        active,
        email_verified,
        created_at,
        updated_at
    )
    VALUES (
        test_auth_user_id,
        'klantportaal@test.nl',
        'Test Gebruiker',
        '+31612345678',
        'Test Beheerder',
        true,
        true,
        NOW(),
        NOW()
    )
    ON CONFLICT (auth_user_id) DO UPDATE
    SET email = EXCLUDED.email,
        full_name = EXCLUDED.full_name,
        active = EXCLUDED.active,
        email_verified = EXCLUDED.email_verified,
        updated_at = NOW()
    RETURNING id INTO test_portal_user_id;

    -- If no rows were returned (conflict), get the existing ID
    IF test_portal_user_id IS NULL THEN
        SELECT id INTO test_portal_user_id
        FROM kantoor.client_portal_users
        WHERE auth_user_id = test_auth_user_id
        LIMIT 1;
    END IF;

    RAISE NOTICE 'Test portal user ID: %', test_portal_user_id;

    -- Step 4: Grant access to test client
    INSERT INTO kantoor.client_access (
        client_portal_user_id,
        client_id,
        can_approve,
        can_reject,
        can_view_history,
        granted_at
    )
    VALUES (
        test_portal_user_id,
        test_client_id,
        true,
        true,
        true,
        NOW()
    )
    ON CONFLICT (client_portal_user_id, client_id) DO UPDATE
    SET can_approve = EXCLUDED.can_approve,
        can_reject = EXCLUDED.can_reject,
        can_view_history = EXCLUDED.can_view_history;

    RAISE NOTICE 'Client access granted';

    -- Step 5: Update "Stadsbrug Renovatie" projects to link to test client
    UPDATE public.projects
    SET client_id = test_client_id,
        updated_at = NOW()
    WHERE name = 'Stadsbrug Renovatie';

    -- Get one of the project IDs for logging
    SELECT id INTO demo_project_id
    FROM public.projects
    WHERE name = 'Stadsbrug Renovatie'
    LIMIT 1;

    IF demo_project_id IS NOT NULL THEN
        RAISE NOTICE 'Demo project(s) linked to test client';
    ELSE
        RAISE NOTICE 'Demo project not found';
    END IF;

    -- Verification
    SELECT COUNT(*) INTO access_count
    FROM kantoor.client_access
    WHERE client_portal_user_id = test_portal_user_id;

    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'CLIENT PORTAL TEST SETUP COMPLETE';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Test client: Demo Klant BV (ID: %)', test_client_id;
    RAISE NOTICE 'Auth user: % (ID: %)', 'klantportaal@test.nl', test_auth_user_id;
    RAISE NOTICE 'Portal user: Test Gebruiker (ID: %)', test_portal_user_id;
    RAISE NOTICE 'Client access grants: %', access_count;
    RAISE NOTICE '';
    RAISE NOTICE 'Login credentials:';
    RAISE NOTICE '  Email: klantportaal@test.nl';
    RAISE NOTICE '  Password: klantportaal';
    RAISE NOTICE '  URL: /portal';
    RAISE NOTICE '========================================';

EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE 'Error during setup: %', SQLERRM;
        RAISE;
END $$;
