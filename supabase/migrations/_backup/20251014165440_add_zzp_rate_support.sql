-- ========================================
-- MIGRATION: Add ZZP Rate Support
-- Created: 2025-01-14
-- Purpose: Add support for different hourly rates for ZZP workers
-- Description:
--   - Adds is_zzp_rate column to kantoor.rate_cards
--   - Adds zzp column to voorman.timesheet_entries
--   - Creates default rates (EUR 50 regular, EUR 75 ZZP)
--   - Creates helper function to get correct rate
-- ========================================

-- ========================================
-- 1. ADD is_zzp_rate COLUMN TO kantoor.rate_cards
-- ========================================

-- Add column to distinguish between regular and ZZP rates
ALTER TABLE kantoor.rate_cards
ADD COLUMN IF NOT EXISTS is_zzp_rate BOOLEAN DEFAULT false;

-- Add index for performance
CREATE INDEX IF NOT EXISTS idx_kantoor_rate_cards_zzp
ON kantoor.rate_cards(function_id, is_zzp_rate, scope)
WHERE is_zzp_rate = true;

-- Add comment for documentation
COMMENT ON COLUMN kantoor.rate_cards.is_zzp_rate IS
'Indicates whether this is a ZZP (freelancer) rate (true) or regular employee rate (false). ZZP rates are typically higher.';

-- ========================================
-- 2. ADD zzp COLUMN TO voorman.timesheet_entries
-- ========================================

-- Add column to store ZZP status at time of entry creation
ALTER TABLE voorman.timesheet_entries
ADD COLUMN IF NOT EXISTS zzp BOOLEAN DEFAULT false;

-- Add index for reporting and filtering
CREATE INDEX IF NOT EXISTS idx_voorman_timesheet_entries_zzp
ON voorman.timesheet_entries(zzp)
WHERE zzp = true;

-- Add comment for documentation
COMMENT ON COLUMN voorman.timesheet_entries.zzp IS
'Snapshot of staff ZZP status at time of entry creation. Used for rate calculation and invoicing.';

-- ========================================
-- 3. INSERT DEFAULT ZZP RATES
-- ========================================

-- Insert default rates for all functions (both regular and ZZP)
-- Regular rates: EUR 50/hour, ZZP rates: EUR 75/hour

DO $$
DECLARE
    func RECORD;
BEGIN
    -- Loop through all functions
    FOR func IN SELECT id, label FROM public.functions
    LOOP
        -- Insert regular rate (EUR 50/hour)
        INSERT INTO kantoor.rate_cards (
            scope,
            function_id,
            rate_hour,
            rate_day,
            is_zzp_rate,
            currency,
            valid_from
        ) VALUES (
            'GLOBAL',
            func.id,
            50.00,
            400.00,  -- 8 hours * EUR 50
            false,
            'EUR',
            CURRENT_DATE
        )
        ON CONFLICT DO NOTHING;

        -- Insert ZZP rate (EUR 75/hour)
        INSERT INTO kantoor.rate_cards (
            scope,
            function_id,
            rate_hour,
            rate_day,
            is_zzp_rate,
            currency,
            valid_from
        ) VALUES (
            'GLOBAL',
            func.id,
            75.00,
            600.00,  -- 8 hours * EUR 75
            true,
            'EUR',
            CURRENT_DATE
        )
        ON CONFLICT DO NOTHING;

        RAISE NOTICE 'Created rates for function: % (Regular: EUR 50/h, ZZP: EUR 75/h)', func.label;
    END LOOP;
END $$;

-- ========================================
-- 4. CREATE HELPER FUNCTION TO GET RATE
-- ========================================

-- Function to get the correct hourly rate based on function and ZZP status
CREATE OR REPLACE FUNCTION kantoor.get_hourly_rate(
    p_function_id UUID,
    p_is_zzp BOOLEAN,
    p_scope TEXT DEFAULT 'GLOBAL',
    p_scope_id UUID DEFAULT NULL
)
RETURNS NUMERIC AS $$
DECLARE
    v_rate NUMERIC;
BEGIN
    -- Try to find rate with specific scope first (PROJECT > CLIENT > GLOBAL)
    IF p_scope_id IS NOT NULL THEN
        -- Try PROJECT scope
        SELECT rate_hour INTO v_rate
        FROM kantoor.rate_cards
        WHERE function_id = p_function_id
          AND is_zzp_rate = p_is_zzp
          AND scope = 'PROJECT'
          AND scope_id = p_scope_id
          AND (valid_from IS NULL OR valid_from <= CURRENT_DATE)
          AND (valid_until IS NULL OR valid_until >= CURRENT_DATE)
        ORDER BY valid_from DESC NULLS LAST
        LIMIT 1;

        IF v_rate IS NOT NULL THEN
            RETURN v_rate;
        END IF;

        -- Try CLIENT scope (get client_id from project)
        SELECT rate_hour INTO v_rate
        FROM kantoor.rate_cards rc
        JOIN public.projects p ON rc.scope_id = p.client_id
        WHERE rc.function_id = p_function_id
          AND rc.is_zzp_rate = p_is_zzp
          AND rc.scope = 'CLIENT'
          AND p.id = p_scope_id
          AND (rc.valid_from IS NULL OR rc.valid_from <= CURRENT_DATE)
          AND (rc.valid_until IS NULL OR rc.valid_until >= CURRENT_DATE)
        ORDER BY rc.valid_from DESC NULLS LAST
        LIMIT 1;

        IF v_rate IS NOT NULL THEN
            RETURN v_rate;
        END IF;
    END IF;

    -- Fall back to GLOBAL rate
    SELECT rate_hour INTO v_rate
    FROM kantoor.rate_cards
    WHERE function_id = p_function_id
      AND is_zzp_rate = p_is_zzp
      AND scope = 'GLOBAL'
      AND (valid_from IS NULL OR valid_from <= CURRENT_DATE)
      AND (valid_until IS NULL OR valid_until >= CURRENT_DATE)
    ORDER BY valid_from DESC NULLS LAST
    LIMIT 1;

    -- Return rate or 0 if not found
    RETURN COALESCE(v_rate, 0);
END;
$$ LANGUAGE plpgsql STABLE;

-- Add comment
COMMENT ON FUNCTION kantoor.get_hourly_rate IS
'Get the applicable hourly rate for a function and ZZP status.
Follows hierarchy: PROJECT > CLIENT > GLOBAL.
Returns current valid rate or 0 if none found.';

-- ========================================
-- 5. CREATE VIEW FOR EASY RATE LOOKUP
-- ========================================

-- Create a view that shows all current rates
CREATE OR REPLACE VIEW kantoor.v_current_rates AS
SELECT
    rc.id,
    rc.scope,
    rc.scope_id,
    f.label as function_name,
    f.id as function_id,
    rc.is_zzp_rate,
    rc.rate_hour,
    rc.rate_day,
    rc.currency,
    rc.valid_from,
    rc.valid_until,
    CASE
        WHEN rc.scope = 'GLOBAL' THEN 'Global Rate'
        WHEN rc.scope = 'CLIENT' THEN c.name
        WHEN rc.scope = 'PROJECT' THEN p.name
    END as scope_name
FROM kantoor.rate_cards rc
JOIN public.functions f ON rc.function_id = f.id
LEFT JOIN public.clients c ON rc.scope = 'CLIENT' AND rc.scope_id = c.id
LEFT JOIN public.projects p ON rc.scope = 'PROJECT' AND rc.scope_id = p.id
WHERE (rc.valid_from IS NULL OR rc.valid_from <= CURRENT_DATE)
  AND (rc.valid_until IS NULL OR rc.valid_until >= CURRENT_DATE)
ORDER BY
    f.label,
    rc.is_zzp_rate,
    CASE rc.scope
        WHEN 'PROJECT' THEN 1
        WHEN 'CLIENT' THEN 2
        WHEN 'GLOBAL' THEN 3
    END;

COMMENT ON VIEW kantoor.v_current_rates IS
'Shows all currently valid rates with function names and scope information';

-- ========================================
-- 6. UPDATE EXISTING ENTRIES (OPTIONAL)
-- ========================================

-- Update existing timesheet_entries with ZZP status from staff table
-- This is a one-time backfill of historical data
UPDATE voorman.timesheet_entries te
SET zzp = (s.zzp = 'true')
FROM public.staff s
WHERE te.staff_id = s.id
  AND te.zzp IS NULL;

-- ========================================
-- 7. VERIFICATION
-- ========================================

DO $$
DECLARE
    rate_cards_count INTEGER;
    zzp_rate_count INTEGER;
    regular_rate_count INTEGER;
    functions_count INTEGER;
BEGIN
    -- Count rate cards
    SELECT COUNT(*) INTO rate_cards_count FROM kantoor.rate_cards;
    SELECT COUNT(*) INTO zzp_rate_count FROM kantoor.rate_cards WHERE is_zzp_rate = true;
    SELECT COUNT(*) INTO regular_rate_count FROM kantoor.rate_cards WHERE is_zzp_rate = false;
    SELECT COUNT(*) INTO functions_count FROM public.functions;

    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'ZZP RATE SUPPORT MIGRATION COMPLETE';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Functions: %', functions_count;
    RAISE NOTICE 'Total rate cards: %', rate_cards_count;
    RAISE NOTICE '  - Regular rates: %', regular_rate_count;
    RAISE NOTICE '  - ZZP rates: %', zzp_rate_count;
    RAISE NOTICE '';
    RAISE NOTICE 'Columns added:';
    RAISE NOTICE '   kantoor.rate_cards.is_zzp_rate';
    RAISE NOTICE '   voorman.timesheet_entries.zzp';
    RAISE NOTICE '';
    RAISE NOTICE 'Functions created:';
    RAISE NOTICE '   kantoor.get_hourly_rate()';
    RAISE NOTICE '';
    RAISE NOTICE 'Views created:';
    RAISE NOTICE '   kantoor.v_current_rates';
    RAISE NOTICE '========================================';
END $$;

-- ========================================
-- MIGRATION COMPLETE
-- ========================================
-- Next steps:
-- 1. Run: supabase db push
-- 2. Verify rates in kantoor.v_current_rates
-- 3. Update frontend to use zzp field from timesheet entries
-- 4. Update rate calculation logic to use kantoor.get_hourly_rate()
-- ========================================
