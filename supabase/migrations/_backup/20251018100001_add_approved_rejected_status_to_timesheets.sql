-- ========================================
-- MIGRATION: Add APPROVED and REJECTED status values to timesheets
-- Created: 2025-10-18
-- Purpose: Fix constraint violation when approving timesheets from office
-- Issue: TimesheetApproval.tsx tries to set status='APPROVED' but constraint only allows DRAFT, SUBMITTED, LOCKED
-- ========================================

-- Drop the existing check constraint
ALTER TABLE voorman.timesheets
DROP CONSTRAINT IF EXISTS timesheets_status_check;

-- Add new check constraint with additional status values
ALTER TABLE voorman.timesheets
ADD CONSTRAINT timesheets_status_check
CHECK (status IN ('DRAFT', 'SUBMITTED', 'LOCKED', 'APPROVED', 'REJECTED'));

-- Update the comment to reflect new status values
COMMENT ON COLUMN voorman.timesheets.status IS 'DRAFT: being edited, SUBMITTED: ready for office review, LOCKED: finalized by foreman, APPROVED: approved by office, REJECTED: rejected by office';

-- Verification
DO $$
DECLARE
    constraint_def TEXT;
BEGIN
    SELECT pg_get_constraintdef(oid)
    INTO constraint_def
    FROM pg_constraint
    WHERE conname = 'timesheets_status_check'
    AND connamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'voorman');

    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'TIMESHEET STATUS CONSTRAINT UPDATED';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'New constraint definition: %', constraint_def;
    RAISE NOTICE '';
    RAISE NOTICE 'Valid status values are now:';
    RAISE NOTICE '  - DRAFT: Timesheet being edited by foreman';
    RAISE NOTICE '  - SUBMITTED: Ready for office review';
    RAISE NOTICE '  - LOCKED: Finalized by foreman (no longer editable)';
    RAISE NOTICE '  - APPROVED: Approved by office (creates work order)';
    RAISE NOTICE '  - REJECTED: Rejected by office';
    RAISE NOTICE '========================================';
END $$;
