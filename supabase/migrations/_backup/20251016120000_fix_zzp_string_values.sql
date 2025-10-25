-- ========================================
-- MIGRATION: Fix ZZP String Values
-- Created: 2025-10-16
-- Purpose: Normalize zzp column values to 'true'/'false' strings
-- Description:
--   - Converts 'YES' to 'true' for existing ZZP workers
--   - Converts NULL and other values to 'false' for non-ZZP workers
--   - Ensures consistency across all staff records
-- ========================================

-- ========================================
-- 1. FIX STAFF TABLE ZZP VALUES
-- ========================================

-- Update any 'YES' values to 'true'
UPDATE public.staff
SET zzp = 'true'
WHERE zzp = 'YES' OR zzp = 'yes' OR zzp = 'Y';

-- Update NULL or empty values to 'false'
UPDATE public.staff
SET zzp = 'false'
WHERE zzp IS NULL OR zzp = '' OR zzp NOT IN ('true', 'false');

-- ========================================
-- 2. ADD CONSTRAINT (OPTIONAL)
-- ========================================

-- Add a check constraint to ensure only 'true' or 'false' values are allowed
-- This prevents future inconsistencies
ALTER TABLE public.staff
DROP CONSTRAINT IF EXISTS staff_zzp_check;

ALTER TABLE public.staff
ADD CONSTRAINT staff_zzp_check
CHECK (zzp IN ('true', 'false'));

-- ========================================
-- 3. VERIFICATION
-- ========================================

DO $$
DECLARE
    total_staff INTEGER;
    zzp_workers INTEGER;
    regular_workers INTEGER;
BEGIN
    -- Count total staff
    SELECT COUNT(*) INTO total_staff FROM public.staff;

    -- Count ZZP workers
    SELECT COUNT(*) INTO zzp_workers FROM public.staff WHERE zzp = 'true';

    -- Count regular workers
    SELECT COUNT(*) INTO regular_workers FROM public.staff WHERE zzp = 'false';

    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'ZZP STRING VALUES MIGRATION COMPLETE';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Total staff: %', total_staff;
    RAISE NOTICE '  - ZZP workers (zzp = ''true''): %', zzp_workers;
    RAISE NOTICE '  - Regular workers (zzp = ''false''): %', regular_workers;
    RAISE NOTICE '';
    RAISE NOTICE 'Constraint added:';
    RAISE NOTICE '   staff.zzp CHECK (zzp IN (''true'', ''false''))';
    RAISE NOTICE '========================================';
END $$;

-- ========================================
-- MIGRATION COMPLETE
-- ========================================
