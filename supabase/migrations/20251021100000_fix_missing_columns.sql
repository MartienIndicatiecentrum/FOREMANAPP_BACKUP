-- ========================================
-- QUICK FIX: Add Missing Columns
-- Created: 2025-10-21
-- Purpose: Add missing columns to existing tables without resetting database
-- ========================================

-- Add missing columns to timesheets table
DO $$ 
BEGIN
    -- Add date column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'timesheets' AND column_name = 'date' AND table_schema = 'public') THEN
        ALTER TABLE public.timesheets ADD COLUMN date DATE;
        RAISE NOTICE 'Added date column to timesheets table';
    END IF;
    
    -- Add week_number column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'timesheets' AND column_name = 'week_number' AND table_schema = 'public') THEN
        ALTER TABLE public.timesheets ADD COLUMN week_number INTEGER;
        RAISE NOTICE 'Added week_number column to timesheets table';
    END IF;
    
    -- Add year column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'timesheets' AND column_name = 'year' AND table_schema = 'public') THEN
        ALTER TABLE public.timesheets ADD COLUMN year INTEGER;
        RAISE NOTICE 'Added year column to timesheets table';
    END IF;
    
    -- Add location_id column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'timesheets' AND column_name = 'location_id' AND table_schema = 'public') THEN
        ALTER TABLE public.timesheets ADD COLUMN location_id UUID;
        RAISE NOTICE 'Added location_id column to timesheets table';
    END IF;
    
    -- Add project_id column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'timesheets' AND column_name = 'project_id' AND table_schema = 'public') THEN
        ALTER TABLE public.timesheets ADD COLUMN project_id UUID;
        RAISE NOTICE 'Added project_id column to timesheets table';
    END IF;
    
    -- Add foreman_id column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'timesheets' AND column_name = 'foreman_id' AND table_schema = 'public') THEN
        ALTER TABLE public.timesheets ADD COLUMN foreman_id UUID;
        RAISE NOTICE 'Added foreman_id column to timesheets table';
    END IF;
END $$;

-- Add missing columns to timesheet_entries table
DO $$ 
BEGIN
    -- Add hours_decimal column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'timesheet_entries' AND column_name = 'hours_decimal' AND table_schema = 'public') THEN
        ALTER TABLE public.timesheet_entries ADD COLUMN hours_decimal DECIMAL(5,2) DEFAULT 0;
        RAISE NOTICE 'Added hours_decimal column to timesheet_entries table';
    END IF;
    
    -- Add regular_hours column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'timesheet_entries' AND column_name = 'regular_hours' AND table_schema = 'public') THEN
        ALTER TABLE public.timesheet_entries ADD COLUMN regular_hours DECIMAL(5,2) DEFAULT 0;
        RAISE NOTICE 'Added regular_hours column to timesheet_entries table';
    END IF;
    
    -- Add overtime_hours column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'timesheet_entries' AND column_name = 'overtime_hours' AND table_schema = 'public') THEN
        ALTER TABLE public.timesheet_entries ADD COLUMN overtime_hours DECIMAL(5,2) DEFAULT 0;
        RAISE NOTICE 'Added overtime_hours column to timesheet_entries table';
    END IF;
    
    -- Add staff_id column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'timesheet_entries' AND column_name = 'staff_id' AND table_schema = 'public') THEN
        ALTER TABLE public.timesheet_entries ADD COLUMN staff_id UUID;
        RAISE NOTICE 'Added staff_id column to timesheet_entries table';
    END IF;
    
    -- Add function_id column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'timesheet_entries' AND column_name = 'function_id' AND table_schema = 'public') THEN
        ALTER TABLE public.timesheet_entries ADD COLUMN function_id UUID;
        RAISE NOTICE 'Added function_id column to timesheet_entries table';
    END IF;
END $$;

-- Create indexes if they don't exist
CREATE INDEX IF NOT EXISTS idx_timesheets_date ON public.timesheets(date);
CREATE INDEX IF NOT EXISTS idx_timesheets_location_id ON public.timesheets(location_id);
CREATE INDEX IF NOT EXISTS idx_timesheets_project_id ON public.timesheets(project_id);
CREATE INDEX IF NOT EXISTS idx_timesheets_foreman_id ON public.timesheets(foreman_id);
CREATE INDEX IF NOT EXISTS idx_timesheets_week_year ON public.timesheets(week_number, year);

-- Update existing data to populate new columns with default values
UPDATE public.timesheets SET 
    date = COALESCE(date, CURRENT_DATE),
    week_number = COALESCE(week_number, EXTRACT(WEEK FROM CURRENT_DATE)),
    year = COALESCE(year, EXTRACT(YEAR FROM CURRENT_DATE))
WHERE date IS NULL OR week_number IS NULL OR year IS NULL;

-- Update timesheet_entries to populate hours_decimal from regular_hours if needed
UPDATE public.timesheet_entries SET 
    hours_decimal = COALESCE(hours_decimal, regular_hours, 0)
WHERE hours_decimal IS NULL;

RAISE NOTICE 'Database schema fix completed successfully!';
