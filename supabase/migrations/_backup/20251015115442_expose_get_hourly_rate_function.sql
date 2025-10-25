-- ========================================
-- MIGRATION: Expose get_hourly_rate function for RPC access
-- Created: 2025-01-15
-- Purpose: Make kantoor.get_hourly_rate accessible via Supabase RPC
-- ========================================

-- Grant USAGE on kantoor schema to authenticated users and service_role
GRANT USAGE ON SCHEMA kantoor TO authenticated, service_role, anon;

-- Grant EXECUTE permission on get_hourly_rate function to authenticated users
GRANT EXECUTE ON FUNCTION kantoor.get_hourly_rate(UUID, BOOLEAN, TEXT, UUID) TO authenticated, service_role, anon;

-- Also grant SELECT on v_current_rates view
GRANT SELECT ON kantoor.v_current_rates TO authenticated, service_role, anon;

-- Grant SELECT on rate_cards table for RLS
GRANT SELECT ON kantoor.rate_cards TO authenticated, service_role, anon;

-- Create RLS policy for rate_cards if it doesn't exist
DO $$
BEGIN
    -- Drop existing policy if it exists
    DROP POLICY IF EXISTS "Allow authenticated users to read rate_cards" ON kantoor.rate_cards;

    -- Create new policy
    CREATE POLICY "Allow authenticated users to read rate_cards"
    ON kantoor.rate_cards
    FOR SELECT
    TO authenticated
    USING (true);
END $$;

-- Enable RLS on rate_cards if not already enabled
ALTER TABLE kantoor.rate_cards ENABLE ROW LEVEL SECURITY;

-- Verify that the function exists
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_proc p
        JOIN pg_namespace n ON p.pronamespace = n.oid
        WHERE n.nspname = 'kantoor'
        AND p.proname = 'get_hourly_rate'
    ) THEN
        RAISE EXCEPTION 'Function kantoor.get_hourly_rate does not exist. Please run migration 20251014165440_add_zzp_rate_support.sql first';
    END IF;

    RAISE NOTICE 'Function kantoor.get_hourly_rate exists and is now accessible via RPC';
END $$;

-- ========================================
-- MIGRATION COMPLETE
-- ========================================
