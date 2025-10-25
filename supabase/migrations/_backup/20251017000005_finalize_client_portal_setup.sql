-- ========================================
-- MIGRATION: Finalize Client Portal Test Setup (Simple Fix)
-- Created: 2025-10-17
-- Purpose: Just link the project to the client (previous migration already created user/access)
-- ========================================

DO $$
DECLARE
    test_client_id UUID;
    projects_updated INTEGER;
BEGIN
    -- Get the Demo Klant BV client ID
    SELECT id INTO test_client_id
    FROM public.clients
    WHERE name = 'Demo Klant BV'
    LIMIT 1;

    IF test_client_id IS NULL THEN
        RAISE EXCEPTION 'Demo Klant BV client not found. Please run previous migration first.';
    END IF;

    -- Update all "Stadsbrug Renovatie" projects to link to test client
    UPDATE public.projects
    SET client_id = test_client_id,
        updated_at = NOW()
    WHERE name = 'Stadsbrug Renovatie'
    AND (client_id IS NULL OR client_id != test_client_id);

    GET DIAGNOSTICS projects_updated = ROW_COUNT;

    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'CLIENT PORTAL SETUP FINALIZED';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Test client: Demo Klant BV (ID: %)', test_client_id;
    RAISE NOTICE 'Projects updated: %', projects_updated;
    RAISE NOTICE '';
    RAISE NOTICE 'Setup complete! Test user can now access work orders.';
    RAISE NOTICE 'Login at /portal with:';
    RAISE NOTICE '  Email: klantportaal@test.nl';
    RAISE NOTICE '  Password: klantportaal';
    RAISE NOTICE '========================================';
END $$;
