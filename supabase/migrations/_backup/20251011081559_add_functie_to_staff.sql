-- ========================================
-- MIGRATION: Add functie column to staff table
-- Created: 2025-10-11
-- Purpose: Add function/role field for staff members
-- ========================================

-- Add functie column with allowed values
ALTER TABLE public.staff
ADD COLUMN IF NOT EXISTS functie TEXT;

-- Add CHECK constraint to ensure only valid values
ALTER TABLE public.staff
DROP CONSTRAINT IF EXISTS staff_functie_check;

ALTER TABLE public.staff
ADD CONSTRAINT staff_functie_check
CHECK (functie IS NULL OR functie IN ('VOORMAN', 'MACHINIST', 'GRONDWERKER', 'STRATENMAKER'));

-- Create index for faster filtering by functie
CREATE INDEX IF NOT EXISTS idx_staff_functie ON public.staff(functie);

-- Add comment for documentation
COMMENT ON COLUMN public.staff.functie IS 'Functie van de medewerker: VOORMAN, MACHINIST, GRONDWERKER, STRATENMAKER';

-- Verify the column was added
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'staff'
  AND column_name = 'functie';
