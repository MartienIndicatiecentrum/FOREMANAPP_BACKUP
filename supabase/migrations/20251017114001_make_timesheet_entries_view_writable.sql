-- ========================================
-- MAKE public.timesheet_entries VIEW WRITABLE
-- Purpose: Allow INSERT, UPDATE, DELETE through view with INSTEAD OF triggers
-- ========================================

-- INSERT trigger
CREATE OR REPLACE FUNCTION public.timesheet_entries_insert()
RETURNS TRIGGER AS $$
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
        notes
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
        NEW.notes
    ) RETURNING * INTO NEW;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER instead_of_insert_timesheet_entries
    INSTEAD OF INSERT ON public.timesheet_entries
    FOR EACH ROW
    EXECUTE FUNCTION public.timesheet_entries_insert();

-- UPDATE trigger
CREATE OR REPLACE FUNCTION public.timesheet_entries_update()
RETURNS TRIGGER AS $$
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
        updated_at = NOW()
    WHERE id = OLD.id
    RETURNING * INTO NEW;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER instead_of_update_timesheet_entries
    INSTEAD OF UPDATE ON public.timesheet_entries
    FOR EACH ROW
    EXECUTE FUNCTION public.timesheet_entries_update();

-- DELETE trigger
CREATE OR REPLACE FUNCTION public.timesheet_entries_delete()
RETURNS TRIGGER AS $$
BEGIN
    DELETE FROM voorman.timesheet_entries
    WHERE id = OLD.id;

    RETURN OLD;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER instead_of_delete_timesheet_entries
    INSTEAD OF DELETE ON public.timesheet_entries
    FOR EACH ROW
    EXECUTE FUNCTION public.timesheet_entries_delete();

-- Grant execute on functions
GRANT EXECUTE ON FUNCTION public.timesheet_entries_insert() TO authenticated;
GRANT EXECUTE ON FUNCTION public.timesheet_entries_update() TO authenticated;
GRANT EXECUTE ON FUNCTION public.timesheet_entries_delete() TO authenticated;

-- Verification
DO $$
BEGIN
    RAISE NOTICE '========================================';
    RAISE NOTICE 'public.timesheet_entries is now WRITABLE';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Created INSTEAD OF triggers for:';
    RAISE NOTICE '  - INSERT';
    RAISE NOTICE '  - UPDATE';
    RAISE NOTICE '  - DELETE';
    RAISE NOTICE '';
    RAISE NOTICE 'Frontend can now write to this view!';
    RAISE NOTICE '========================================';
END $$;
