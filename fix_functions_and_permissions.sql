-- ========================================
-- FIX: Functions table and permissions
-- Run this in Supabase SQL Editor
-- ========================================

-- Step 1: Grant permissions on kantoor schema
GRANT USAGE ON SCHEMA kantoor TO authenticated, service_role, anon;

-- Step 2: Grant EXECUTE on get_hourly_rate function
GRANT EXECUTE ON FUNCTION kantoor.get_hourly_rate(UUID, BOOLEAN, TEXT, UUID) TO authenticated, service_role, anon;

-- Step 3: Grant SELECT on views and tables
GRANT SELECT ON kantoor.v_current_rates TO authenticated, service_role, anon;
GRANT SELECT ON kantoor.rate_cards TO authenticated, service_role, anon;

-- Step 4: Drop and recreate RLS policy for rate_cards
DROP POLICY IF EXISTS "Allow authenticated users to read rate_cards" ON kantoor.rate_cards;

CREATE POLICY "Allow authenticated users to read rate_cards"
ON kantoor.rate_cards
FOR SELECT
TO authenticated
USING (true);

-- Step 5: Enable RLS
ALTER TABLE kantoor.rate_cards ENABLE ROW LEVEL SECURITY;

-- Step 6: Insert default functions WITHOUT category column
-- First check what columns exist
DO $$
BEGIN
  -- Insert functions based on the actual table structure
  INSERT INTO public.functions (id, label, description, active)
  VALUES
    (gen_random_uuid(), 'Machinist', 'Machinist operator', true),
    (gen_random_uuid(), 'Voorman', 'Foreman supervisor', true),
    (gen_random_uuid(), 'Hulpkracht', 'Helper/assistant', true),
    (gen_random_uuid(), 'Chauffeur', 'Driver', true),
    (gen_random_uuid(), 'Technicus', 'Technician', true)
  ON CONFLICT (label) DO NOTHING;

  RAISE NOTICE 'Functions inserted successfully';
END $$;

-- Step 7: Verify setup
DO $$
DECLARE
  func_count INTEGER;
  rate_count INTEGER;
  view_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO func_count FROM public.functions;
  SELECT COUNT(*) INTO rate_count FROM kantoor.rate_cards;
  SELECT COUNT(*) INTO view_count FROM kantoor.v_current_rates;

  RAISE NOTICE '========================================';
  RAISE NOTICE 'Setup Complete!';
  RAISE NOTICE '========================================';
  RAISE NOTICE 'Functions: %', func_count;
  RAISE NOTICE 'Rate cards: %', rate_count;
  RAISE NOTICE 'Current rates: %', view_count;
  RAISE NOTICE '';
  RAISE NOTICE 'Please refresh your browser now!';
  RAISE NOTICE '========================================';
END $$;
