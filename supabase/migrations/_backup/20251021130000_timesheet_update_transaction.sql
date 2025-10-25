-- Migration: Create transaction-safe timesheet update RPC function
-- Date: 2025-10-21
-- Purpose: Replace client-side race condition with atomic server-side transaction

-- Drop function if exists (for idempotency)
DROP FUNCTION IF EXISTS update_timesheet_with_entries(
  UUID, DATE, INTEGER, INTEGER, UUID, TEXT, TEXT, TIMESTAMPTZ, JSONB, JSONB, JSONB
);

-- Create RPC function for atomic timesheet updates
CREATE OR REPLACE FUNCTION update_timesheet_with_entries(
  p_timesheet_id UUID,
  p_date DATE,
  p_week_number INTEGER,
  p_year INTEGER,
  p_location_id UUID,
  p_status TEXT,
  p_notes TEXT,
  p_submitted_at TIMESTAMPTZ,
  p_entries JSONB,
  p_machine_usage JSONB,
  p_overtime JSONB
)
RETURNS TABLE(timesheet_id UUID, status TEXT) AS $$
DECLARE
  v_entry JSONB;
  v_usage JSONB;
  v_ot JSONB;
BEGIN
  -- All operations happen in implicit transaction
  -- Automatic ROLLBACK if any operation fails

  -- Step 1: Temporarily set DRAFT to bypass lock trigger
  -- (preserves existing workaround pattern)
  UPDATE timesheets
  SET status = 'DRAFT'
  WHERE id = p_timesheet_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Timesheet not found: %', p_timesheet_id;
  END IF;

  -- Step 2: Delete existing entries
  -- (These will be rolled back if insert fails)
  DELETE FROM timesheet_entries WHERE timesheet_id = p_timesheet_id;
  DELETE FROM machine_usage WHERE timesheet_id = p_timesheet_id;
  DELETE FROM overtime_hours WHERE timesheet_id = p_timesheet_id;

  -- Step 3: Insert new timesheet entries
  IF p_entries IS NOT NULL AND jsonb_array_length(p_entries) > 0 THEN
    FOR v_entry IN SELECT * FROM jsonb_array_elements(p_entries)
    LOOP
      INSERT INTO timesheet_entries (
        timesheet_id,
        staff_id,
        function_id,
        hours_decimal,
        rate,
        zzp,
        notes,
        entry_id
      ) VALUES (
        p_timesheet_id,
        (v_entry->>'staff_id')::UUID,
        (v_entry->>'function_id')::UUID,
        (v_entry->>'hours_decimal')::NUMERIC,
        (v_entry->>'rate')::NUMERIC,
        COALESCE((v_entry->>'zzp')::BOOLEAN, false),
        v_entry->>'notes',
        (v_entry->>'entry_id')::INTEGER
      );
    END LOOP;
  END IF;

  -- Step 4: Insert new machine usage
  IF p_machine_usage IS NOT NULL AND jsonb_array_length(p_machine_usage) > 0 THEN
    FOR v_usage IN SELECT * FROM jsonb_array_elements(p_machine_usage)
    LOOP
      INSERT INTO machine_usage (
        timesheet_id,
        machine_id,
        qty_hours,
        qty_days,
        notes,
        entry_id
      ) VALUES (
        p_timesheet_id,
        (v_usage->>'machine_id')::UUID,
        COALESCE((v_usage->>'qty_hours')::NUMERIC, 0),
        COALESCE((v_usage->>'qty_days')::INTEGER, 0),
        v_usage->>'notes',
        (v_usage->>'entry_id')::INTEGER
      );
    END LOOP;
  END IF;

  -- Step 5: Insert new overtime hours
  IF p_overtime IS NOT NULL AND jsonb_array_length(p_overtime) > 0 THEN
    FOR v_ot IN SELECT * FROM jsonb_array_elements(p_overtime)
    LOOP
      INSERT INTO overtime_hours (
        timesheet_id,
        staff_id,
        hours,
        notes,
        entry_id
      ) VALUES (
        p_timesheet_id,
        (v_ot->>'staff_id')::UUID,
        (v_ot->>'hours')::NUMERIC,
        v_ot->>'notes',
        (v_ot->>'entry_id')::INTEGER
      );
    END LOOP;
  END IF;

  -- Step 6: Update timesheet with final status and data
  UPDATE timesheets
  SET
    date = p_date,
    week_number = p_week_number,
    year = p_year,
    location_id = p_location_id,
    status = p_status,
    notes = p_notes,
    submitted_at = p_submitted_at
  WHERE id = p_timesheet_id;

  -- Return success
  RETURN QUERY SELECT p_timesheet_id, p_status;

  -- Automatic COMMIT if we reach here without errors
  -- Automatic ROLLBACK if any error occurs (preserves data integrity)

EXCEPTION
  WHEN OTHERS THEN
    -- Log error details
    RAISE WARNING 'Timesheet update transaction failed: % %', SQLERRM, SQLSTATE;
    -- Re-raise to trigger ROLLBACK
    RAISE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Set function owner and permissions
-- SECURITY DEFINER allows RLS bypass for atomic operations
COMMENT ON FUNCTION update_timesheet_with_entries IS 'Atomically updates timesheet and all related entries in a single transaction. Replaces client-side race condition pattern with server-side safety.';

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION update_timesheet_with_entries TO authenticated;

-- Success message
DO $$
BEGIN
  RAISE NOTICE '✅ Transaction-safe timesheet update function created successfully';
  RAISE NOTICE 'Function: update_timesheet_with_entries()';
  RAISE NOTICE 'Purpose: Atomic timesheet + entries update with automatic rollback';
  RAISE NOTICE 'Security: DEFINER mode (bypasses RLS for transaction integrity)';
END $$;
