-- ========================================
-- FIX: Complete setup (Fixed code column type)
-- ========================================

-- Step 1: Grant all permissions
GRANT USAGE ON SCHEMA kantoor TO authenticated, service_role, anon;
GRANT USAGE ON SCHEMA public TO authenticated, service_role, anon;
GRANT EXECUTE ON FUNCTION kantoor.get_hourly_rate(UUID, BOOLEAN, TEXT, UUID) TO authenticated, service_role, anon;
GRANT SELECT ON kantoor.v_current_rates TO authenticated, service_role, anon;
GRANT SELECT ON kantoor.rate_cards TO authenticated, service_role, anon;
GRANT SELECT ON public.functions TO authenticated, service_role, anon;
GRANT SELECT ON public.machines TO authenticated, service_role, anon;

-- Step 2: Fix RLS policy
DO $$
BEGIN
  DROP POLICY IF EXISTS "Allow authenticated users to read rate_cards" ON kantoor.rate_cards;
EXCEPTION
  WHEN undefined_object THEN NULL;
END $$;

CREATE POLICY "Allow authenticated users to read rate_cards"
ON kantoor.rate_cards FOR SELECT TO authenticated USING (true);

ALTER TABLE kantoor.rate_cards ENABLE ROW LEVEL SECURITY;

-- Step 3: Insert functions (cast to text for comparison)
INSERT INTO public.functions (id, code, label, description)
SELECT
  gen_random_uuid(),
  code,
  label,
  description
FROM (VALUES
  ('MACHINIST', 'Machinist', 'Machinist operator'),
  ('VOORMAN', 'Voorman', 'Foreman supervisor'),
  ('HULPKRACHT', 'Hulpkracht', 'Helper/assistant'),
  ('CHAUFFEUR', 'Chauffeur', 'Driver'),
  ('TECHNICUS', 'Technicus', 'Technician'),
  ('METSELAAR', 'Metselaar', 'Bricklayer'),
  ('TIMMERMAN', 'Timmerman', 'Carpenter'),
  ('ELEKTRICIEN', 'Elektricien', 'Electrician'),
  ('LOODGIETER', 'Loodgieter', 'Plumber'),
  ('SCHILDER', 'Schilder', 'Painter')
) AS v(code, label, description)
WHERE NOT EXISTS (
  SELECT 1 FROM public.functions f
  WHERE f.code::text = v.code OR f.label = v.label
);

-- Step 4: Verify setup
DO $$
DECLARE
  func_count INTEGER;
  machine_count INTEGER;
  rate_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO func_count FROM public.functions;
  SELECT COUNT(*) INTO machine_count FROM public.machines;
  SELECT COUNT(*) INTO rate_count FROM kantoor.rate_cards;

  RAISE NOTICE '';
  RAISE NOTICE '========================================';
  RAISE NOTICE '          SETUP COMPLETE!               ';
  RAISE NOTICE '========================================';
  RAISE NOTICE 'Functions: % (should be >= 10)', func_count;
  RAISE NOTICE 'Machines: %', machine_count;
  RAISE NOTICE 'Rate cards: %', rate_count;
  RAISE NOTICE '';
  RAISE NOTICE '  REFRESH YOUR BROWSER NOW (F5)!       ';
  RAISE NOTICE '========================================';
END $$;
