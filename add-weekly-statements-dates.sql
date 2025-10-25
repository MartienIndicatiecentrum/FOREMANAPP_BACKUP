-- ================================================================================
-- ADD MISSING DATE COLUMNS TO WEEKLY_STATEMENTS
-- Adds week_start and week_end columns that are referenced in the frontend
-- Safe to run - uses IF NOT EXISTS logic
-- ================================================================================

-- Add week_start and week_end columns to weekly_statements
DO $$
BEGIN
    -- Check week_start
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public'
        AND table_name = 'weekly_statements'
        AND column_name = 'week_start'
    ) THEN
        ALTER TABLE public.weekly_statements ADD COLUMN week_start DATE;
        RAISE NOTICE '✅ Added week_start column to weekly_statements';
    ELSE
        RAISE NOTICE 'ℹ️  Column week_start already exists in weekly_statements';
    END IF;

    -- Check week_end
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public'
        AND table_name = 'weekly_statements'
        AND column_name = 'week_end'
    ) THEN
        ALTER TABLE public.weekly_statements ADD COLUMN week_end DATE;
        RAISE NOTICE '✅ Added week_end column to weekly_statements';
    ELSE
        RAISE NOTICE 'ℹ️  Column week_end already exists in weekly_statements';
    END IF;
END $$;

-- Verify the columns were added
SELECT
    'weekly_statements' as table_name,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
AND table_name = 'weekly_statements'
AND column_name IN ('week_start', 'week_end', 'week_number', 'year')
ORDER BY column_name;

-- Success message
DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '════════════════════════════════════════════════════════════';
    RAISE NOTICE '✅ PATCH COMPLETE';
    RAISE NOTICE '════════════════════════════════════════════════════════════';
    RAISE NOTICE 'Added week_start and week_end columns to weekly_statements';
    RAISE NOTICE 'The weekly statement fetch errors should now be resolved.';
    RAISE NOTICE '════════════════════════════════════════════════════════════';
END $$;
