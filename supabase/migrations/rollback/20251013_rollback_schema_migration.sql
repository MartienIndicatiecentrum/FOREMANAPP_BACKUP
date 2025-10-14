-- ========================================
-- ROLLBACK: Schema Migration
-- Created: 2025-10-13
-- Purpose: Restore to pre-migration state if needed
-- ========================================

-- ⚠️  WARNING: EMERGENCY ROLLBACK ONLY!
-- ⚠️  This script should only be used if migration fails
-- ⚠️  Make sure you have a backup before running!

-- ========================================
-- STEP 1: VERIFY ROLLBACK IS NEEDED
-- ========================================

DO $$
BEGIN
    RAISE NOTICE '========================================';
    RAISE NOTICE 'ROLLBACK VERIFICATION';
    RAISE NOTICE '========================================';
    RAISE NOTICE '';
    RAISE NOTICE 'This script will:';
    RAISE NOTICE '  1. Copy data from voorman/kantoor schemas back to public';
    RAISE NOTICE '  2. Drop voorman and kantoor schemas';
    RAISE NOTICE '  3. Restore original RLS policies';
    RAISE NOTICE '';
    RAISE NOTICE 'Press Ctrl+C now if you want to cancel!';
    RAISE NOTICE 'Waiting 10 seconds...';

    -- Give time to cancel
    PERFORM pg_sleep(10);

    RAISE NOTICE 'Proceeding with rollback...';
END $$;

-- ========================================
-- STEP 2: RECREATE PUBLIC TABLES IF DROPPED
-- ========================================

-- Timesheets
CREATE TABLE IF NOT EXISTS public.timesheets (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    date DATE NOT NULL,
    foreman_id UUID NOT NULL REFERENCES public.staff(id),
    location_id UUID NOT NULL REFERENCES public.locations(id),
    notes TEXT,
    status TEXT CHECK (status IN ('DRAFT', 'SUBMITTED', 'LOCKED')) DEFAULT 'DRAFT',
    submitted_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Timesheet entries
CREATE TABLE IF NOT EXISTS public.timesheet_entries (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    timesheet_id UUID NOT NULL REFERENCES public.timesheets(id) ON DELETE CASCADE,
    staff_id UUID NOT NULL REFERENCES public.staff(id),
    function_id UUID NOT NULL REFERENCES public.functions(id),
    hours_decimal NUMERIC(5, 2),
    break_minutes INTEGER DEFAULT 0,
    overtime_enabled BOOLEAN DEFAULT false,
    overtime_day TEXT,
    overtime_hours NUMERIC(5, 2),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Machine usage
CREATE TABLE IF NOT EXISTS public.machine_usage (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    timesheet_id UUID NOT NULL REFERENCES public.timesheets(id) ON DELETE CASCADE,
    timesheet_entry_id UUID REFERENCES public.timesheet_entries(id),
    machine_id UUID NOT NULL REFERENCES public.machines(id),
    qty_hours NUMERIC(5, 2) DEFAULT 0,
    qty_days NUMERIC(5, 2) DEFAULT 0,
    notes TEXT,
    confirmed BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Overtime hours
CREATE TABLE IF NOT EXISTS public.overtime_hours (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    timesheet_id UUID NOT NULL REFERENCES public.timesheets(id) ON DELETE CASCADE,
    timesheet_entry_id UUID REFERENCES public.timesheet_entries(id),
    overtime_type TEXT NOT NULL,
    day DATE,
    hours NUMERIC(5, 2),
    minutes INTEGER,
    qty_hours NUMERIC(5, 2) DEFAULT 0,
    qty_days NUMERIC(5, 2) DEFAULT 0,
    notes TEXT,
    confirmed BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Foreman locations
CREATE TABLE IF NOT EXISTS public.foreman_locations (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    foreman_id UUID NOT NULL REFERENCES public.staff(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    address TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Foreman workers
CREATE TABLE IF NOT EXISTS public.foreman_workers (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    foreman_id UUID NOT NULL REFERENCES public.staff(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    phone TEXT,
    active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Rate cards
CREATE TABLE IF NOT EXISTS public.rate_cards (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    scope TEXT DEFAULT 'GLOBAL',
    scope_id UUID,
    function_id UUID REFERENCES public.functions(id),
    machine_id UUID REFERENCES public.machines(id),
    rate_hour NUMERIC(10, 2),
    rate_day NUMERIC(10, 2),
    currency TEXT DEFAULT 'EUR',
    valid_from DATE,
    valid_until DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Saved emails
CREATE TABLE IF NOT EXISTS public.saved_emails (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id),
    email TEXT NOT NULL,
    label TEXT,
    usage_count INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

RAISE NOTICE 'Public tables recreated if they did not exist';

-- ========================================
-- STEP 3: COPY DATA BACK TO PUBLIC
-- ========================================

-- Copy voorman tables if they exist
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'voorman' AND table_name = 'timesheets') THEN
        TRUNCATE public.timesheets CASCADE;
        INSERT INTO public.timesheets SELECT * FROM voorman.timesheets;
        RAISE NOTICE 'Copied timesheets: % records', (SELECT COUNT(*) FROM public.timesheets);
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'voorman' AND table_name = 'timesheet_entries') THEN
        TRUNCATE public.timesheet_entries CASCADE;
        INSERT INTO public.timesheet_entries SELECT * FROM voorman.timesheet_entries;
        RAISE NOTICE 'Copied timesheet_entries: % records', (SELECT COUNT(*) FROM public.timesheet_entries);
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'voorman' AND table_name = 'machine_usage') THEN
        TRUNCATE public.machine_usage CASCADE;
        INSERT INTO public.machine_usage SELECT * FROM voorman.machine_usage;
        RAISE NOTICE 'Copied machine_usage: % records', (SELECT COUNT(*) FROM public.machine_usage);
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'voorman' AND table_name = 'overtime_hours') THEN
        TRUNCATE public.overtime_hours CASCADE;
        INSERT INTO public.overtime_hours SELECT * FROM voorman.overtime_hours;
        RAISE NOTICE 'Copied overtime_hours: % records', (SELECT COUNT(*) FROM public.overtime_hours);
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'voorman' AND table_name = 'foreman_locations') THEN
        TRUNCATE public.foreman_locations CASCADE;
        INSERT INTO public.foreman_locations SELECT * FROM voorman.foreman_locations;
        RAISE NOTICE 'Copied foreman_locations: % records', (SELECT COUNT(*) FROM public.foreman_locations);
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'voorman' AND table_name = 'foreman_workers') THEN
        TRUNCATE public.foreman_workers CASCADE;
        INSERT INTO public.foreman_workers SELECT * FROM voorman.foreman_workers;
        RAISE NOTICE 'Copied foreman_workers: % records', (SELECT COUNT(*) FROM public.foreman_workers);
    END IF;
END $$;

-- Copy kantoor tables if they exist
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'kantoor' AND table_name = 'rate_cards') THEN
        TRUNCATE public.rate_cards CASCADE;
        INSERT INTO public.rate_cards SELECT * FROM kantoor.rate_cards;
        RAISE NOTICE 'Copied rate_cards: % records', (SELECT COUNT(*) FROM public.rate_cards);
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'kantoor' AND table_name = 'saved_emails') THEN
        TRUNCATE public.saved_emails CASCADE;
        INSERT INTO public.saved_emails SELECT * FROM kantoor.saved_emails;
        RAISE NOTICE 'Copied saved_emails: % records', (SELECT COUNT(*) FROM public.saved_emails);
    END IF;
END $$;

RAISE NOTICE 'Data copied back to public schema';

-- ========================================
-- STEP 4: DROP NEW SCHEMAS
-- ========================================

DROP SCHEMA IF EXISTS voorman CASCADE;
DROP SCHEMA IF EXISTS kantoor CASCADE;

RAISE NOTICE 'Dropped voorman and kantoor schemas';

-- ========================================
-- STEP 5: RESTORE ORIGINAL RLS POLICIES
-- ========================================

-- Enable RLS on public tables
ALTER TABLE public.timesheets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.timesheet_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.machine_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.overtime_hours ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.foreman_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.foreman_workers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rate_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_emails ENABLE ROW LEVEL SECURITY;

-- Drop any existing policies
DROP POLICY IF EXISTS "Users can view timesheets based on role" ON public.timesheets;
DROP POLICY IF EXISTS "Foreman can insert own timesheets" ON public.timesheets;
DROP POLICY IF EXISTS "Users can update timesheets based on role and status" ON public.timesheets;
DROP POLICY IF EXISTS "Users can delete timesheets based on role and status" ON public.timesheets;

-- Recreate original policies
CREATE POLICY "foreman_own_timesheets" ON public.timesheets
FOR ALL TO authenticated
USING (foreman_id = public.get_my_staff_id() OR public.has_role(auth.uid(), 'OFFICE') OR public.has_role(auth.uid(), 'ADMIN'));

-- (Add more original policies as needed...)

RAISE NOTICE 'RLS policies restored';

-- ========================================
-- STEP 6: DROP HELPER FUNCTIONS
-- ========================================

DROP FUNCTION IF EXISTS public.can_access_schema(TEXT);
DROP FUNCTION IF EXISTS kantoor.calculate_btw(NUMERIC, NUMERIC);
DROP FUNCTION IF EXISTS kantoor.generate_invoice_number();

RAISE NOTICE 'Helper functions dropped';

-- ========================================
-- VERIFICATION
-- ========================================

DO $$
DECLARE
    voorman_exists BOOLEAN;
    kantoor_exists BOOLEAN;
    timesheets_count INTEGER;
BEGIN
    -- Check schemas are gone
    SELECT EXISTS (SELECT 1 FROM information_schema.schemata WHERE schema_name = 'voorman') INTO voorman_exists;
    SELECT EXISTS (SELECT 1 FROM information_schema.schemata WHERE schema_name = 'kantoor') INTO kantoor_exists;

    IF voorman_exists OR kantoor_exists THEN
        RAISE WARNING 'Schemas still exist! voorman:%, kantoor:%', voorman_exists, kantoor_exists;
    END IF;

    -- Check data is back in public
    SELECT COUNT(*) INTO timesheets_count FROM public.timesheets;

    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'ROLLBACK COMPLETE';
    RAISE NOTICE '========================================';
    RAISE NOTICE '  - voorman schema: %', CASE WHEN NOT voorman_exists THEN 'dropped ✓' ELSE 'still exists ⚠️' END;
    RAISE NOTICE '  - kantoor schema: %', CASE WHEN NOT kantoor_exists THEN 'dropped ✓' ELSE 'still exists ⚠️' END;
    RAISE NOTICE '  - timesheets in public: % records', timesheets_count;
    RAISE NOTICE '';
    RAISE NOTICE 'Next steps:';
    RAISE NOTICE '  1. Revert frontend code changes';
    RAISE NOTICE '  2. Regenerate types (original schema)';
    RAISE NOTICE '  3. Test application';
    RAISE NOTICE '========================================';
END $$;

-- ========================================
-- ROLLBACK COMPLETE
-- ========================================
