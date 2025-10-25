-- ========================================
-- MIGRATION: Fix timesheets UPDATE trigger RETURN value
-- Created: 2025-10-19
-- Purpose: Fix trigger to return actual row from underlying table, not NEW
-- Issue: Type mismatch error "returned row structure does not match"
-- ========================================

-- Recreate the trigger function with proper RETURN handling
CREATE OR REPLACE FUNCTION public.update_timesheets_view()
RETURNS TRIGGER AS $$
BEGIN
    -- Update the underlying voorman.timesheets table
    UPDATE voorman.timesheets
    SET
        date = NEW.date,
        foreman_id = NEW.foreman_id,
        location_id = NEW.location_id,
        status = NEW.status,
        notes = NEW.notes,
        submitted_at = NEW.submitted_at,
        updated_at = NOW()
    WHERE id = NEW.id;

    -- Return the ACTUAL updated row from the underlying table
    -- This ensures column types and structure match exactly
    -- IMPORTANT: Columns must be in same order as view definition
    SELECT
        t.id,
        t.date,
        t.foreman_id,
        t.location_id,
        t.status,
        t.notes,
        t.submitted_at,
        t.created_at,
        t.updated_at
    INTO NEW
    FROM voorman.timesheets t
    WHERE t.id = NEW.id;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Verification
DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'TIMESHEETS UPDATE TRIGGER FIXED';
    RAISE NOTICE '========================================';
    RAISE NOTICE '';
    RAISE NOTICE 'Changes:';
    RAISE NOTICE '  ✓ Trigger now returns actual row from voorman.timesheets';
    RAISE NOTICE '  ✓ Fixes "returned row structure does not match" error';
    RAISE NOTICE '  ✓ UPDATE ... RETURNING queries will now work';
    RAISE NOTICE '';
    RAISE NOTICE 'Test with:';
    RAISE NOTICE '  UPDATE public.timesheets';
    RAISE NOTICE '  SET status = ''APPROVED''';
    RAISE NOTICE '  WHERE id = ''<uuid>''';
    RAISE NOTICE '  RETURNING *;';
    RAISE NOTICE '========================================';
END $$;

-- ========================================
-- MIGRATION COMPLETE
-- ========================================
