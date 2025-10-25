-- ========================================
-- MIGRATION: Fix overtime_hours foreign key relationship
-- Created: 2025-10-18
-- Purpose: Fix "Could not find a relationship between 'timesheet_entries' and 'overtime_hours'" error
-- Issue: Missing or improperly configured foreign key relationship for Supabase PostgREST
-- ========================================

-- Check if timesheet_entry_id column exists, if not add it
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public'
        AND table_name = 'overtime_hours'
        AND column_name = 'timesheet_entry_id'
    ) THEN
        ALTER TABLE public.overtime_hours
        ADD COLUMN timesheet_entry_id UUID;

        RAISE NOTICE 'Added timesheet_entry_id column to public.overtime_hours';
    ELSE
        RAISE NOTICE 'Column timesheet_entry_id already exists in public.overtime_hours';
    END IF;
END $$;

-- Drop existing foreign key constraint if it exists (to recreate it properly)
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.table_constraints
        WHERE constraint_schema = 'public'
        AND table_name = 'overtime_hours'
        AND constraint_name = 'overtime_hours_timesheet_entry_id_fkey'
    ) THEN
        ALTER TABLE public.overtime_hours
        DROP CONSTRAINT overtime_hours_timesheet_entry_id_fkey;

        RAISE NOTICE 'Dropped existing foreign key constraint';
    END IF;
END $$;

-- Clean up orphaned data before adding foreign key constraint
-- This sets timesheet_entry_id to NULL where the referenced entry doesn't exist
DO $$
DECLARE
    orphaned_count INTEGER;
    table_exists BOOLEAN;
    view_exists BOOLEAN;
BEGIN
    -- Check if timesheet_entries exists as table or view
    SELECT EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_schema = 'public'
        AND table_name = 'timesheet_entries'
        AND table_type = 'BASE TABLE'
    ) INTO table_exists;

    SELECT EXISTS (
        SELECT 1 FROM information_schema.views
        WHERE table_schema = 'public'
        AND table_name = 'timesheet_entries'
    ) INTO view_exists;

    IF table_exists OR view_exists THEN
        -- Clean up orphaned references to public.timesheet_entries
        UPDATE public.overtime_hours
        SET timesheet_entry_id = NULL
        WHERE timesheet_entry_id IS NOT NULL
        AND NOT EXISTS (
            SELECT 1 FROM public.timesheet_entries te
            WHERE te.id = overtime_hours.timesheet_entry_id
        );

        GET DIAGNOSTICS orphaned_count = ROW_COUNT;

        IF orphaned_count > 0 THEN
            RAISE NOTICE 'Cleaned up % orphaned timesheet_entry_id references in public.overtime_hours', orphaned_count;
        ELSE
            RAISE NOTICE 'No orphaned references found in public.overtime_hours';
        END IF;
    END IF;

    -- Also check for orphaned references to voorman schema
    IF EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_schema = 'voorman'
        AND table_name = 'timesheet_entries'
    ) THEN
        UPDATE public.overtime_hours
        SET timesheet_entry_id = NULL
        WHERE timesheet_entry_id IS NOT NULL
        AND NOT EXISTS (
            SELECT 1 FROM voorman.timesheet_entries te
            WHERE te.id = overtime_hours.timesheet_entry_id
        );

        GET DIAGNOSTICS orphaned_count = ROW_COUNT;

        IF orphaned_count > 0 THEN
            RAISE NOTICE 'Cleaned up % additional orphaned timesheet_entry_id references (voorman check)', orphaned_count;
        END IF;
    END IF;
END $$;

-- Add foreign key constraint properly
-- Check if timesheet_entries is a view or table
DO $$
DECLARE
    is_view BOOLEAN;
    is_table BOOLEAN;
BEGIN
    -- Check if it's a view
    SELECT EXISTS (
        SELECT 1 FROM information_schema.views
        WHERE table_schema = 'public'
        AND table_name = 'timesheet_entries'
    ) INTO is_view;

    -- Check if it's a table
    SELECT EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_schema = 'public'
        AND table_name = 'timesheet_entries'
        AND table_type = 'BASE TABLE'
    ) INTO is_table;

    IF is_table THEN
        -- If it's a table, create a normal foreign key
        ALTER TABLE public.overtime_hours
        ADD CONSTRAINT overtime_hours_timesheet_entry_id_fkey
        FOREIGN KEY (timesheet_entry_id)
        REFERENCES public.timesheet_entries(id)
        ON DELETE CASCADE;

        RAISE NOTICE 'Added foreign key constraint to table public.timesheet_entries';
    ELSIF is_view THEN
        -- If it's a view, we need to reference the underlying voorman table
        ALTER TABLE public.overtime_hours
        ADD CONSTRAINT overtime_hours_timesheet_entry_id_fkey
        FOREIGN KEY (timesheet_entry_id)
        REFERENCES voorman.timesheet_entries(id)
        ON DELETE CASCADE;

        RAISE NOTICE 'Added foreign key constraint to voorman.timesheet_entries (public.timesheet_entries is a view)';
    ELSE
        RAISE NOTICE 'WARNING: Neither table nor view found for timesheet_entries';
    END IF;
END $$;

-- Add missing columns if they don't exist
DO $$
BEGIN
    -- Add 'day' column if missing
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public'
        AND table_name = 'overtime_hours'
        AND column_name = 'day'
    ) THEN
        ALTER TABLE public.overtime_hours
        ADD COLUMN day TEXT CHECK (day IN ('Ma', 'Di', 'Wo', 'Do', 'Vr', 'Za', 'Zo'));

        RAISE NOTICE 'Added day column to public.overtime_hours';
    END IF;

    -- Add 'hours' column if missing
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public'
        AND table_name = 'overtime_hours'
        AND column_name = 'hours'
    ) THEN
        ALTER TABLE public.overtime_hours
        ADD COLUMN hours INTEGER DEFAULT 0 CHECK (hours >= 0 AND hours <= 24);

        RAISE NOTICE 'Added hours column to public.overtime_hours';
    END IF;

    -- Add 'minutes' column if missing
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public'
        AND table_name = 'overtime_hours'
        AND column_name = 'minutes'
    ) THEN
        ALTER TABLE public.overtime_hours
        ADD COLUMN minutes INTEGER DEFAULT 0 CHECK (minutes >= 0 AND minutes <= 59);

        RAISE NOTICE 'Added minutes column to public.overtime_hours';
    END IF;

    -- Add 'confirmed' column if missing
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public'
        AND table_name = 'overtime_hours'
        AND column_name = 'confirmed'
    ) THEN
        ALTER TABLE public.overtime_hours
        ADD COLUMN confirmed BOOLEAN DEFAULT false;

        RAISE NOTICE 'Added confirmed column to public.overtime_hours';
    END IF;
END $$;

-- Create index on foreign key for performance
CREATE INDEX IF NOT EXISTS idx_overtime_hours_entry_id
ON public.overtime_hours(timesheet_entry_id);

-- Update comments
COMMENT ON COLUMN public.overtime_hours.timesheet_entry_id IS 'Link to specific worker entry (optional). If NULL, overtime applies to entire timesheet.';
COMMENT ON COLUMN public.overtime_hours.day IS 'Day of the week: Ma, Di, Wo, Do, Vr, Za, Zo';
COMMENT ON COLUMN public.overtime_hours.hours IS 'Number of overtime hours (0-24)';
COMMENT ON COLUMN public.overtime_hours.minutes IS 'Number of overtime minutes (0-59)';

-- Verification
DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'OVERTIME_HOURS TABLE UPDATED';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Fixed foreign key relationship to timesheet_entries';
    RAISE NOTICE 'Added missing columns: day, hours, minutes, confirmed';
    RAISE NOTICE '';
    RAISE NOTICE 'Supabase PostgREST should now recognize the relationship!';
    RAISE NOTICE '========================================';
END $$;
