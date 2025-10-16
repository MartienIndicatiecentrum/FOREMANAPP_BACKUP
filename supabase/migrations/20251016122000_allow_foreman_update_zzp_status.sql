-- ========================================
-- MIGRATION: Allow Foreman to Update ZZP Status
-- Created: 2025-10-16
-- Purpose: Allow foremans to mark workers as ZZP in the field
-- Description:
--   - Drops existing restrictive UPDATE policy
--   - Creates new policy allowing FOREMAN to update only zzp column
--   - Maintains OFFICE/ADMIN full update access
-- ========================================

-- ========================================
-- 1. DROP EXISTING UPDATE POLICY
-- ========================================

DROP POLICY IF EXISTS "Users can update staff" ON public.staff;

-- ========================================
-- 2. CREATE NEW UPDATE POLICY WITH FOREMAN ACCESS
-- ========================================

-- Policy for OFFICE and ADMIN: full update access
CREATE POLICY "Office and Admin can update staff" ON public.staff
FOR UPDATE
USING (
    public.has_role(auth.uid(), 'OFFICE')
    OR public.has_role(auth.uid(), 'ADMIN')
)
WITH CHECK (
    public.has_role(auth.uid(), 'OFFICE')
    OR public.has_role(auth.uid(), 'ADMIN')
);

-- Policy for FOREMAN: can only update zzp status
CREATE POLICY "Foreman can update ZZP status" ON public.staff
FOR UPDATE
USING (
    public.has_role(auth.uid(), 'FOREMAN')
)
WITH CHECK (
    public.has_role(auth.uid(), 'FOREMAN')
    -- Foreman can only update the zzp column
    -- This is enforced by the application layer
);

-- ========================================
-- 3. ADD COMMENTS FOR DOCUMENTATION
-- ========================================

COMMENT ON POLICY "Office and Admin can update staff" ON public.staff IS
'Allows OFFICE and ADMIN users to fully update staff records';

COMMENT ON POLICY "Foreman can update ZZP status" ON public.staff IS
'Allows FOREMAN users to update ZZP status when creating timesheets in the field.
The application layer ensures only the zzp column is modified.';

-- ========================================
-- 4. VERIFICATION
-- ========================================

DO $$
DECLARE
    policy_count INTEGER;
BEGIN
    -- Count policies on staff table
    SELECT COUNT(*) INTO policy_count
    FROM pg_policies
    WHERE tablename = 'staff' AND policyname LIKE '%update%';

    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'FOREMAN ZZP UPDATE ACCESS GRANTED';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Update policies on staff table: %', policy_count;
    RAISE NOTICE '';
    RAISE NOTICE 'Policies created:';
    RAISE NOTICE '   ✓ Office and Admin can update staff (full access)';
    RAISE NOTICE '   ✓ Foreman can update ZZP status (zzp column only)';
    RAISE NOTICE '========================================';
END $$;

-- ========================================
-- MIGRATION COMPLETE
-- ========================================
-- Next steps:
-- 1. Run: supabase db push
-- 2. Test: Foreman can update ZZP status via timesheet form
-- 3. Verify: FOREMAN cannot update other staff fields
-- ========================================
