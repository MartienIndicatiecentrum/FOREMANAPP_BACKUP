-- ========================================
-- MIGRATION: Fix - Add ZZP Column to Timesheet Entries
-- Created: 2025-10-15
-- Purpose: Add zzp column to public.timesheet_entries table
-- Description:
--   Previous migration targeted voorman.timesheet_entries (wrong schema)
--   This migration adds the column to public.timesheet_entries (correct schema)
-- ========================================

-- Add zzp column to public.timesheet_entries
ALTER TABLE public.timesheet_entries
ADD COLUMN IF NOT EXISTS zzp BOOLEAN DEFAULT false;

-- Add index for reporting and filtering
CREATE INDEX IF NOT EXISTS idx_timesheet_entries_zzp
ON public.timesheet_entries(zzp)
WHERE zzp = true;

-- Add comment for documentation
COMMENT ON COLUMN public.timesheet_entries.zzp IS
'Snapshot of staff ZZP status at time of entry creation. Used for rate calculation and invoicing.';

-- Update existing entries with ZZP status from staff table
UPDATE public.timesheet_entries te
SET zzp = (s.zzp = 'true')
FROM public.staff s
WHERE te.staff_id = s.id
  AND te.zzp = false;

-- Verification
DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'ZZP COLUMN ADDED TO TIMESHEET ENTRIES';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Column added: public.timesheet_entries.zzp';
    RAISE NOTICE 'Index created: idx_timesheet_entries_zzp';
    RAISE NOTICE '========================================';
END $$;
