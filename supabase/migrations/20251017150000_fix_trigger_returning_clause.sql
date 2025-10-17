-- ========================================
-- FIX: Trigger RETURNING clause structure mismatch
-- Issue: "returned row structure does not match the structure of the triggering table"
-- Root Cause: RETURNING * returns all table columns, but view expects specific column order
-- Solution: Explicitly list RETURNING columns to match view structure exactly
-- ========================================

-- Fix INSERT trigger - explicitly list columns in RETURNING clause
CREATE OR REPLACE FUNCTION public.timesheet_entries_insert()
RETURNS TRIGGER AS $$
DECLARE
    v_result record;
BEGIN
    INSERT INTO voorman.timesheet_entries (
        id,
        timesheet_id,
        staff_id,
        function_id,
        hours_decimal,
        break_minutes,
        overtime_enabled,
        overtime_day,
        overtime_hours,
        notes,
        zzp
    ) VALUES (
        COALESCE(NEW.id, gen_random_uuid()),
        NEW.timesheet_id,
        NEW.staff_id,
        NEW.function_id,
        NEW.hours_decimal,
        COALESCE(NEW.break_minutes, 0),
        COALESCE(NEW.overtime_enabled, false),
        NEW.overtime_day,
        NEW.overtime_hours,
        NEW.notes,
        COALESCE(NEW.zzp, false)
    )
    RETURNING
        id,
        timesheet_id,
        staff_id,
        function_id,
        hours_decimal,
        break_minutes,
        overtime_enabled,
        overtime_day,
        overtime_hours,
        notes,
        zzp,
        created_at,
        updated_at
    INTO v_result;

    -- Map result to NEW record matching view structure
    NEW.id := v_result.id;
    NEW.timesheet_id := v_result.timesheet_id;
    NEW.staff_id := v_result.staff_id;
    NEW.function_id := v_result.function_id;
    NEW.hours_decimal := v_result.hours_decimal;
    NEW.break_minutes := v_result.break_minutes;
    NEW.overtime_enabled := v_result.overtime_enabled;
    NEW.overtime_day := v_result.overtime_day;
    NEW.overtime_hours := v_result.overtime_hours;
    NEW.notes := v_result.notes;
    NEW.zzp := v_result.zzp;
    NEW.created_at := v_result.created_at;
    NEW.updated_at := v_result.updated_at;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Fix UPDATE trigger - explicitly list columns in RETURNING clause
CREATE OR REPLACE FUNCTION public.timesheet_entries_update()
RETURNS TRIGGER AS $$
DECLARE
    v_result record;
BEGIN
    UPDATE voorman.timesheet_entries
    SET
        timesheet_id = NEW.timesheet_id,
        staff_id = NEW.staff_id,
        function_id = NEW.function_id,
        hours_decimal = NEW.hours_decimal,
        break_minutes = NEW.break_minutes,
        overtime_enabled = NEW.overtime_enabled,
        overtime_day = NEW.overtime_day,
        overtime_hours = NEW.overtime_hours,
        notes = NEW.notes,
        zzp = NEW.zzp,
        updated_at = NOW()
    WHERE id = OLD.id
    RETURNING
        id,
        timesheet_id,
        staff_id,
        function_id,
        hours_decimal,
        break_minutes,
        overtime_enabled,
        overtime_day,
        overtime_hours,
        notes,
        zzp,
        created_at,
        updated_at
    INTO v_result;

    -- Map result to NEW record matching view structure
    NEW.id := v_result.id;
    NEW.timesheet_id := v_result.timesheet_id;
    NEW.staff_id := v_result.staff_id;
    NEW.function_id := v_result.function_id;
    NEW.hours_decimal := v_result.hours_decimal;
    NEW.break_minutes := v_result.break_minutes;
    NEW.overtime_enabled := v_result.overtime_enabled;
    NEW.overtime_day := v_result.overtime_day;
    NEW.overtime_hours := v_result.overtime_hours;
    NEW.notes := v_result.notes;
    NEW.zzp := v_result.zzp;
    NEW.created_at := v_result.created_at;
    NEW.updated_at := v_result.updated_at;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Verification
DO $$
BEGIN
    RAISE NOTICE '========================================';
    RAISE NOTICE 'FIXED: Trigger RETURNING clause';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Updated functions:';
    RAISE NOTICE '  - public.timesheet_entries_insert()';
    RAISE NOTICE '  - public.timesheet_entries_update()';
    RAISE NOTICE '';
    RAISE NOTICE 'Changes:';
    RAISE NOTICE '  - Replaced RETURNING * with explicit column list';
    RAISE NOTICE '  - Added intermediate v_result variable';
    RAISE NOTICE '  - Explicitly map columns to NEW record';
    RAISE NOTICE '';
    RAISE NOTICE 'This ensures returned structure matches view structure exactly';
    RAISE NOTICE '========================================';
END $$;
