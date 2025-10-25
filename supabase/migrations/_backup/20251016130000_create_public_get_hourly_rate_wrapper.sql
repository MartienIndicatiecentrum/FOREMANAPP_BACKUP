-- ========================================
-- MIGRATION: Create public wrapper for get_hourly_rate
-- Created: 2025-01-16
-- Purpose: Create a public schema wrapper function for kantoor.get_hourly_rate
-- Description:
--   Supabase RPC calls can only access functions in the public schema.
--   This migration creates a wrapper function in public that calls kantoor.get_hourly_rate.
-- ========================================

-- Drop the function if it already exists
DROP FUNCTION IF EXISTS public.get_hourly_rate(UUID, BOOLEAN, TEXT, UUID);

-- Create public wrapper function
CREATE OR REPLACE FUNCTION public.get_hourly_rate(
    p_function_id UUID,
    p_is_zzp BOOLEAN,
    p_scope TEXT DEFAULT 'GLOBAL',
    p_scope_id UUID DEFAULT NULL
)
RETURNS NUMERIC AS $$
BEGIN
    -- Call the kantoor schema function
    RETURN kantoor.get_hourly_rate(p_function_id, p_is_zzp, p_scope, p_scope_id);
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

-- Add comment
COMMENT ON FUNCTION public.get_hourly_rate IS
'Public wrapper for kantoor.get_hourly_rate.
Get the applicable hourly rate for a function and ZZP status.
Follows hierarchy: PROJECT > CLIENT > GLOBAL.
Returns current valid rate or 0 if none found.';

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION public.get_hourly_rate TO authenticated;

-- Verification
DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'PUBLIC GET_HOURLY_RATE WRAPPER CREATED';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Function created: public.get_hourly_rate()';
    RAISE NOTICE 'Wraps: kantoor.get_hourly_rate()';
    RAISE NOTICE 'Accessible via: supabase.rpc("get_hourly_rate", {...})';
    RAISE NOTICE '========================================';
END $$;
