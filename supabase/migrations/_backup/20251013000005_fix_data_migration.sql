-- ========================================
-- MIGRATION: Fix Data Migration (Idempotent)
-- Created: 2025-10-13
-- Purpose: Handle case where tables exist but data needs migration
-- Status: FIX - Idempotent data copy
-- ========================================

-- This migration safely copies data even if tables already exist

-- ========================================
-- 1. CHECK AND COPY VOORMAN DATA
-- ========================================

DO $$
DECLARE
    timesheets_voorman_count INTEGER;
    timesheets_public_count INTEGER;
BEGIN
    -- Check if voorman.timesheets has data
    SELECT COUNT(*) INTO timesheets_voorman_count FROM voorman.timesheets;
    SELECT COUNT(*) INTO timesheets_public_count FROM public.timesheets;

    RAISE NOTICE 'Current state:';
    RAISE NOTICE '  - public.timesheets: % records', timesheets_public_count;
    RAISE NOTICE '  - voorman.timesheets: % records', timesheets_voorman_count;

    IF timesheets_voorman_count = 0 AND timesheets_public_count > 0 THEN
        RAISE NOTICE 'Copying data from public to voorman...';

        -- Copy timesheets
        INSERT INTO voorman.timesheets
        SELECT * FROM public.timesheets
        ON CONFLICT (id) DO NOTHING;

        -- Copy timesheet_entries
        INSERT INTO voorman.timesheet_entries
        SELECT * FROM public.timesheet_entries
        ON CONFLICT (id) DO NOTHING;

        -- Copy machine_usage
        INSERT INTO voorman.machine_usage
        SELECT * FROM public.machine_usage
        ON CONFLICT (id) DO NOTHING;

        -- Copy overtime_hours
        INSERT INTO voorman.overtime_hours
        SELECT * FROM public.overtime_hours
        ON CONFLICT (id) DO NOTHING;

        -- Copy foreman_locations
        INSERT INTO voorman.foreman_locations
        SELECT * FROM public.foreman_locations
        ON CONFLICT (id) DO NOTHING;

        -- Copy foreman_workers
        INSERT INTO voorman.foreman_workers
        SELECT * FROM public.foreman_workers
        ON CONFLICT (id) DO NOTHING;

        RAISE NOTICE 'Data copied successfully!';
    ELSIF timesheets_voorman_count > 0 THEN
        RAISE NOTICE 'Data already exists in voorman schema - skipping copy';
    ELSE
        RAISE NOTICE 'No data to copy (both schemas empty)';
    END IF;
END $$;

-- ========================================
-- 2. CHECK AND COPY KANTOOR DATA
-- ========================================

DO $$
DECLARE
    rate_cards_kantoor_count INTEGER;
    rate_cards_public_count INTEGER;
BEGIN
    -- Check if kantoor.rate_cards has data
    SELECT COUNT(*) INTO rate_cards_kantoor_count FROM kantoor.rate_cards WHERE EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='kantoor' AND table_name='rate_cards');
    SELECT COUNT(*) INTO rate_cards_public_count FROM public.rate_cards WHERE EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='rate_cards');

    RAISE NOTICE 'Kantoor data state:';
    RAISE NOTICE '  - public.rate_cards: % records', rate_cards_public_count;
    RAISE NOTICE '  - kantoor.rate_cards: % records', rate_cards_kantoor_count;

    IF rate_cards_kantoor_count = 0 AND rate_cards_public_count > 0 THEN
        RAISE NOTICE 'Copying rate_cards from public to kantoor...';

        INSERT INTO kantoor.rate_cards
        SELECT * FROM public.rate_cards
        ON CONFLICT (id) DO NOTHING;

        -- Copy saved_emails if exists
        IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='saved_emails') THEN
            INSERT INTO kantoor.saved_emails
            SELECT * FROM public.saved_emails
            ON CONFLICT (id) DO NOTHING;
        END IF;

        RAISE NOTICE 'Kantoor data copied successfully!';
    ELSIF rate_cards_kantoor_count > 0 THEN
        RAISE NOTICE 'Data already exists in kantoor schema - skipping copy';
    END IF;
END $$;

-- ========================================
-- 3. VERIFICATION
-- ========================================

DO $$
DECLARE
    voorman_count INTEGER;
    kantoor_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO voorman_count FROM voorman.timesheets;
    SELECT COUNT(*) INTO kantoor_count FROM kantoor.rate_cards;

    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'MIGRATION STATUS';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Voorman schema: % timesheets', voorman_count;
    RAISE NOTICE 'Kantoor schema: % rate_cards', kantoor_count;
    RAISE NOTICE '========================================';
END $$;

-- ========================================
-- MIGRATION COMPLETE: Fix
-- ========================================
