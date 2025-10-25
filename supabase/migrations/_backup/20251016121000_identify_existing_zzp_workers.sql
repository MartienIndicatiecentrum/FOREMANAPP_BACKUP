-- ========================================
-- MIGRATION: Identify and Mark Existing ZZP Workers
-- Created: 2025-10-16
-- Purpose: Find staff with ZZP company details and mark them as ZZP workers
-- Description:
--   - Identifies staff with zzp_company_name, zzp_kvk, or zzp_btw filled in
--   - Updates their zzp status to 'true'
-- ========================================

-- ========================================
-- 1. IDENTIFY EXISTING ZZP WORKERS
-- ========================================

-- Update staff to zzp = 'true' if they have any ZZP company information
UPDATE public.staff
SET zzp = 'true'
WHERE (
    zzp_company_name IS NOT NULL AND zzp_company_name != ''
) OR (
    zzp_kvk IS NOT NULL AND zzp_kvk != ''
) OR (
    zzp_btw IS NOT NULL AND zzp_btw != ''
);

-- ========================================
-- 2. VERIFICATION
-- ========================================

DO $$
DECLARE
    total_staff INTEGER;
    zzp_workers INTEGER;
    regular_workers INTEGER;
    updated_count INTEGER;
    worker_record RECORD;
BEGIN
    -- Count total staff
    SELECT COUNT(*) INTO total_staff FROM public.staff;

    -- Count ZZP workers
    SELECT COUNT(*) INTO zzp_workers FROM public.staff WHERE zzp = 'true';

    -- Count regular workers
    SELECT COUNT(*) INTO regular_workers FROM public.staff WHERE zzp = 'false';

    -- Count staff with ZZP details
    SELECT COUNT(*) INTO updated_count
    FROM public.staff
    WHERE zzp = 'true' AND (
        zzp_company_name IS NOT NULL OR
        zzp_kvk IS NOT NULL OR
        zzp_btw IS NOT NULL
    );

    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'EXISTING ZZP WORKERS IDENTIFIED';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Total staff: %', total_staff;
    RAISE NOTICE '  - ZZP workers: %', zzp_workers;
    RAISE NOTICE '  - Regular workers: %', regular_workers;
    RAISE NOTICE '';
    RAISE NOTICE 'Workers with ZZP company details: %', updated_count;
    RAISE NOTICE '========================================';

    -- Show the identified ZZP workers
    IF zzp_workers > 0 THEN
        RAISE NOTICE '';
        RAISE NOTICE 'Identified ZZP workers:';
        FOR worker_record IN (
            SELECT full_name, zzp_company_name
            FROM public.staff
            WHERE zzp = 'true'
        ) LOOP
            RAISE NOTICE '  - % (Company: %)', worker_record.full_name, COALESCE(worker_record.zzp_company_name, 'N/A');
        END LOOP;
    END IF;

    RAISE NOTICE '========================================';
END $$;

-- ========================================
-- MIGRATION COMPLETE
-- ========================================
