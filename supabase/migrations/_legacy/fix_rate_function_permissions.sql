-- ========================================
-- FIX: Expose get_hourly_rate and ensure functions exist
-- Run this manually in Supabase SQL Editor
-- ========================================

-- 1. Grant permissions on kantoor schema
GRANT USAGE ON SCHEMA kantoor TO authenticated, service_role, anon;

-- 2. Grant EXECUTE on get_hourly_rate function
GRANT EXECUTE ON FUNCTION kantoor.get_hourly_rate(UUID, BOOLEAN, TEXT, UUID) TO authenticated, service_role, anon;

-- 3. Grant SELECT on views and tables
GRANT SELECT ON kantoor.v_current_rates TO authenticated, service_role, anon;
GRANT SELECT ON kantoor.rate_cards TO authenticated, service_role, anon;

-- 4. Create RLS policy for rate_cards
DROP POLICY IF EXISTS "Allow authenticated users to read rate_cards" ON kantoor.rate_cards;

CREATE POLICY "Allow authenticated users to read rate_cards"
ON kantoor.rate_cards
FOR SELECT
TO authenticated
USING (true);

-- Enable RLS
ALTER TABLE kantoor.rate_cards ENABLE ROW LEVEL SECURITY;

-- 5. Ensure default functions exist
INSERT INTO public.functions (id, label, description, category, active)
VALUES
  (gen_random_uuid(), 'Machinist', 'Machinist operator', 'PRODUCTION', true),
  (gen_random_uuid(), 'Voorman', 'Foreman supervisor', 'MANAGEMENT', true),
  (gen_random_uuid(), 'Hulpkracht', 'Helper/assistant', 'PRODUCTION', true),
  (gen_random_uuid(), 'Chauffeur', 'Driver', 'TRANSPORT', true),
  (gen_random_uuid(), 'Technicus', 'Technician', 'TECHNICAL', true)
ON CONFLICT (label) DO NOTHING;

-- 6. Verify and show current state
SELECT 'Functions count: ' || COUNT(*) FROM public.functions;
SELECT 'Rate cards count: ' || COUNT(*) FROM kantoor.rate_cards;
SELECT 'Current rates count: ' || COUNT(*) FROM kantoor.v_current_rates;

-- Done!
SELECT 'Setup complete! Please refresh your browser.' as status;
