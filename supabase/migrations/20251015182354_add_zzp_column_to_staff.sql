-- ========================================
-- MIGRATION: Add ZZP Column to Staff Table
-- Created: 2025-10-15
-- Purpose: Add the zzp column to the public.staff table
-- Description:
--   - Adds zzp column as TEXT type to match constraint requirements
--   - Sets default value to 'false' for non-ZZP workers
--   - Identifies existing ZZP workers based on company details
--   - Adds check constraint for data integrity
-- ========================================

-- ========================================
-- 1. ADD ZZP COLUMN TO STAFF TABLE
-- ========================================

-- Add zzp column if it doesn't exist (TEXT type to match string constraint)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public'
        AND table_name = 'staff'
        AND column_name = 'zzp'
    ) THEN
        ALTER TABLE public.staff
        ADD COLUMN zzp TEXT DEFAULT 'false' NOT NULL;

        RAISE NOTICE 'Added zzp column to staff table';
    ELSE
        RAISE NOTICE 'zzp column already exists on staff table';
    END IF;
END $$;

-- ========================================
-- 2. IDENTIFY EXISTING ZZP WORKERS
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
-- 3. ADD CHECK CONSTRAINT
-- ========================================

-- Drop constraint if it exists (for idempotency)
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.table_constraints
        WHERE constraint_name = 'staff_zzp_check'
        AND table_name = 'staff'
        AND table_schema = 'public'
    ) THEN
        ALTER TABLE public.staff DROP CONSTRAINT staff_zzp_check;
        RAISE NOTICE 'Dropped existing staff_zzp_check constraint';
    END IF;
END $$;

-- Add check constraint to ensure only 'true' or 'false' values
ALTER TABLE public.staff
ADD CONSTRAINT staff_zzp_check
CHECK (zzp IN ('true', 'false'));

-- ========================================
-- 4. ADD INDEX FOR PERFORMANCE
-- ========================================

-- Create index for faster ZZP worker queries
CREATE INDEX IF NOT EXISTS idx_staff_zzp
ON public.staff(zzp)
WHERE zzp = 'true';

-- ========================================
-- 5. ADD COLUMN COMMENT
-- ========================================

COMMENT ON COLUMN public.staff.zzp IS
'Indicates whether this staff member is a ZZP worker (freelancer).
Values: ''true'' for ZZP workers, ''false'' for regular employees.
Used for rate calculation and invoice generation.';

-- ========================================
-- 6. VERIFICATION
-- ========================================

DO $$
DECLARE
    total_staff INTEGER;
    zzp_workers INTEGER;
    regular_workers INTEGER;
    staff_with_zzp_details INTEGER;
    worker_record RECORD;
BEGIN
    -- Count total staff
    SELECT COUNT(*) INTO total_staff FROM public.staff;

    -- Count ZZP workers
    SELECT COUNT(*) INTO zzp_workers FROM public.staff WHERE zzp = 'true';

    -- Count regular workers
    SELECT COUNT(*) INTO regular_workers FROM public.staff WHERE zzp = 'false';

    -- Count staff with ZZP details
    SELECT COUNT(*) INTO staff_with_zzp_details
    FROM public.staff
    WHERE zzp = 'true' AND (
        zzp_company_name IS NOT NULL OR
        zzp_kvk IS NOT NULL OR
        zzp_btw IS NOT NULL
    );

    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'ZZP COLUMN MIGRATION COMPLETE';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Total staff: %', total_staff;
    RAISE NOTICE '  - ZZP workers: %', zzp_workers;
    RAISE NOTICE '  - Regular workers: %', regular_workers;
    RAISE NOTICE '';
    RAISE NOTICE 'Staff with ZZP company details: %', staff_with_zzp_details;
    RAISE NOTICE '';
    RAISE NOTICE 'Constraint added: zzp IN (''true'', ''false'')';
    RAISE NOTICE 'Index created: idx_staff_zzp';
    RAISE NOTICE '========================================';

    -- Show the identified ZZP workers
    IF zzp_workers > 0 THEN
        RAISE NOTICE '';
        RAISE NOTICE 'Identified ZZP workers:';
        FOR worker_record IN (
            SELECT full_name, zzp_company_name, email
            FROM public.staff
            WHERE zzp = 'true'
            ORDER BY full_name
        ) LOOP
            RAISE NOTICE '  - % (Company: %, Email: %)',
                worker_record.full_name,
                COALESCE(worker_record.zzp_company_name, 'N/A'),
                COALESCE(worker_record.email, 'N/A');
        END LOOP;
    ELSE
        RAISE NOTICE '';
        RAISE NOTICE '�  No ZZP workers found.';
        RAISE NOTICE '    To mark a staff member as ZZP, update their record with ZZP company details:';
        RAISE NOTICE '    UPDATE public.staff SET zzp = ''true'', zzp_company_name = ''Company Name'' WHERE id = ''staff-id'';';
    END IF;

    RAISE NOTICE '========================================';
END $$;

-- ========================================
-- MIGRATION COMPLETE
-- ========================================
-- Next steps:
-- 1. Run: supabase db push
-- 2. Verify the zzp column exists: SELECT * FROM information_schema.columns WHERE table_name = 'staff' AND column_name = 'zzp';
-- 3. Check ZZP workers: SELECT full_name, zzp, zzp_company_name FROM staff WHERE zzp = 'true';
-- 4. Test the ZzpInvoiceGenerator component in the frontend
-- ========================================
