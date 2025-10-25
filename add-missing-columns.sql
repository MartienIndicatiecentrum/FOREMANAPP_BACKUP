-- ================================================================================
-- ADD MISSING COLUMNS MIGRATION
-- Adds columns that exist in the codebase but are missing from cloud database
-- Safe to run - uses IF NOT EXISTS logic where possible
-- ================================================================================

-- Add zzp column to timesheet_entries (tracks if this entry is for a ZZP worker)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public'
        AND table_name = 'timesheet_entries'
        AND column_name = 'zzp'
    ) THEN
        ALTER TABLE public.timesheet_entries ADD COLUMN zzp BOOLEAN DEFAULT false;
        RAISE NOTICE '✅ Added zzp column to timesheet_entries';
    ELSE
        RAISE NOTICE 'ℹ️  Column zzp already exists in timesheet_entries';
    END IF;
END $$;

-- Verify work_orders has all required columns
DO $$
BEGIN
    -- Check total_costs
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public'
        AND table_name = 'work_orders'
        AND column_name = 'total_costs'
    ) THEN
        ALTER TABLE public.work_orders ADD COLUMN total_costs DECIMAL(10,2) DEFAULT 0;
        RAISE NOTICE '✅ Added total_costs column to work_orders';
    ELSE
        RAISE NOTICE 'ℹ️  Column total_costs already exists in work_orders';
    END IF;

    -- Check total_hours
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public'
        AND table_name = 'work_orders'
        AND column_name = 'total_hours'
    ) THEN
        ALTER TABLE public.work_orders ADD COLUMN total_hours DECIMAL(10,2) DEFAULT 0;
        RAISE NOTICE '✅ Added total_hours column to work_orders';
    ELSE
        RAISE NOTICE 'ℹ️  Column total_hours already exists in work_orders';
    END IF;

    -- Check btw_percentage
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public'
        AND table_name = 'work_orders'
        AND column_name = 'btw_percentage'
    ) THEN
        ALTER TABLE public.work_orders ADD COLUMN btw_percentage DECIMAL(5,2) DEFAULT 21;
        RAISE NOTICE '✅ Added btw_percentage column to work_orders';
    ELSE
        RAISE NOTICE 'ℹ️  Column btw_percentage already exists in work_orders';
    END IF;

    -- Check btw_amount
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public'
        AND table_name = 'work_orders'
        AND column_name = 'btw_amount'
    ) THEN
        ALTER TABLE public.work_orders ADD COLUMN btw_amount DECIMAL(10,2) DEFAULT 0;
        RAISE NOTICE '✅ Added btw_amount column to work_orders';
    ELSE
        RAISE NOTICE 'ℹ️  Column btw_amount already exists in work_orders';
    END IF;

    -- Check total_including_btw
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public'
        AND table_name = 'work_orders'
        AND column_name = 'total_including_btw'
    ) THEN
        ALTER TABLE public.work_orders ADD COLUMN total_including_btw DECIMAL(10,2) DEFAULT 0;
        RAISE NOTICE '✅ Added total_including_btw column to work_orders';
    ELSE
        RAISE NOTICE 'ℹ️  Column total_including_btw already exists in work_orders';
    END IF;

    -- Check expiry_date
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public'
        AND table_name = 'work_orders'
        AND column_name = 'expiry_date'
    ) THEN
        ALTER TABLE public.work_orders ADD COLUMN expiry_date DATE;
        RAISE NOTICE '✅ Added expiry_date column to work_orders';
    ELSE
        RAISE NOTICE 'ℹ️  Column expiry_date already exists in work_orders';
    END IF;

    -- Check timesheet_id
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public'
        AND table_name = 'work_orders'
        AND column_name = 'timesheet_id'
    ) THEN
        ALTER TABLE public.work_orders ADD COLUMN timesheet_id UUID REFERENCES public.timesheets(id);
        RAISE NOTICE '✅ Added timesheet_id column to work_orders';
    ELSE
        RAISE NOTICE 'ℹ️  Column timesheet_id already exists in work_orders';
    END IF;
END $$;

-- Verify machine_usage table exists and has required columns
DO $$
BEGIN
    -- Check if machine_usage table exists
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_schema = 'public'
        AND table_name = 'machine_usage'
    ) THEN
        CREATE TABLE public.machine_usage (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            timesheet_id UUID REFERENCES public.timesheets(id) ON DELETE CASCADE,
            timesheet_entry_id UUID REFERENCES public.timesheet_entries(id) ON DELETE CASCADE,
            machine_id UUID REFERENCES public.machines(id),
            quantity DECIMAL(10,2) DEFAULT 1,
            qty_hours DECIMAL(10,2) DEFAULT 0,
            qty_days DECIMAL(10,2) DEFAULT 0,
            notes TEXT,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
            updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );
        RAISE NOTICE '✅ Created machine_usage table';
    ELSE
        RAISE NOTICE 'ℹ️  Table machine_usage already exists';

        -- Check qty_hours column
        IF NOT EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_schema = 'public'
            AND table_name = 'machine_usage'
            AND column_name = 'qty_hours'
        ) THEN
            ALTER TABLE public.machine_usage ADD COLUMN qty_hours DECIMAL(10,2) DEFAULT 0;
            RAISE NOTICE '✅ Added qty_hours column to machine_usage';
        END IF;

        -- Check qty_days column
        IF NOT EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_schema = 'public'
            AND table_name = 'machine_usage'
            AND column_name = 'qty_days'
        ) THEN
            ALTER TABLE public.machine_usage ADD COLUMN qty_days DECIMAL(10,2) DEFAULT 0;
            RAISE NOTICE '✅ Added qty_days column to machine_usage';
        END IF;
    END IF;
END $$;

-- Verify overtime_hours table exists
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_schema = 'public'
        AND table_name = 'overtime_hours'
    ) THEN
        CREATE TABLE public.overtime_hours (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            timesheet_entry_id UUID REFERENCES public.timesheet_entries(id) ON DELETE CASCADE,
            day_of_week TEXT,
            hours DECIMAL(5,2) DEFAULT 0,
            percentage DECIMAL(5,2) DEFAULT 150,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
            updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );
        RAISE NOTICE '✅ Created overtime_hours table';
    ELSE
        RAISE NOTICE 'ℹ️  Table overtime_hours already exists';
    END IF;
END $$;

-- Final verification query
SELECT
    'timesheet_entries' as table_name,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
AND table_name = 'timesheet_entries'
AND column_name IN ('zzp', 'hours_decimal', 'regular_hours', 'overtime_hours')
ORDER BY column_name;

SELECT
    'work_orders' as table_name,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
AND table_name = 'work_orders'
AND column_name IN ('total_costs', 'total_hours', 'btw_percentage', 'btw_amount', 'total_including_btw')
ORDER BY column_name;

-- Success message
DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '════════════════════════════════════════════════════════════';
    RAISE NOTICE '✅ MIGRATION COMPLETE';
    RAISE NOTICE '════════════════════════════════════════════════════════════';
    RAISE NOTICE 'All missing columns have been added to the database.';
    RAISE NOTICE 'You can now test the Foreman portal without column errors.';
    RAISE NOTICE '════════════════════════════════════════════════════════════';
END $$;
