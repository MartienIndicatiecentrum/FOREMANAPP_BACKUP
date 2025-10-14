-- ADD TEST TIMESHEETS ONLY
-- This script only adds timesheets and related data
-- Copy/paste into Supabase SQL Editor and click "Run"

-- 1. Ensure test client exists (upsert)
INSERT INTO public.clients (id, name, address, billing_email, contact_phone, active)
VALUES (
  '11111111-1111-1111-1111-111111111111',
  'Demo Klant BV',
  'Damstraat 1, 1012 Amsterdam',
  'factuur@demoklant.nl',
  '+31612345678',
  true
)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  address = EXCLUDED.address,
  billing_email = EXCLUDED.billing_email,
  contact_phone = EXCLUDED.contact_phone;

-- 2. Ensure test project exists (upsert)
INSERT INTO public.projects (id, client_id, name, code, description, active)
VALUES (
  '22222222-2222-2222-2222-222222222222',
  '11111111-1111-1111-1111-111111111111',
  'Stadsbrug Renovatie',
  'SBR2025',
  'Renovatie van de stadsbrug in het centrum',
  true
)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  code = EXCLUDED.code,
  description = EXCLUDED.description;

-- 3. Ensure test locations exist (upsert)
INSERT INTO public.locations (id, project_id, name, address, active)
VALUES
  (
    '33333333-3333-3333-3333-333333333331',
    '22222222-2222-2222-2222-222222222222',
    'Locatie Noord',
    'Noordstraat 123, Amsterdam',
    true
  ),
  (
    '33333333-3333-3333-3333-333333333332',
    '22222222-2222-2222-2222-222222222222',
    'Locatie Zuid',
    'Zuidplein 456, Amsterdam',
    true
  )
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  address = EXCLUDED.address;

-- 4. Get function IDs (they already exist)
-- We'll use them in the queries below

-- 5. Ensure test staff exists (upsert)
INSERT INTO public.staff (id, full_name, phone, email, functie, external, active)
VALUES
  (
    's1111111-1111-1111-1111-111111111111',
    'Jan de Vries',
    '+31612345671',
    'jan@example.nl',
    'VOORMAN',
    false,
    true
  ),
  (
    's2222222-2222-2222-2222-222222222222',
    'Kees Bakker',
    '+31612345672',
    'kees@example.nl',
    'MACHINIST',
    false,
    true
  ),
  (
    's3333333-3333-3333-3333-333333333333',
    'Piet Smit',
    '+31612345673',
    'piet@example.nl',
    'GRONDWERKER',
    false,
    true
  ),
  (
    's4444444-4444-4444-4444-444444444444',
    'Henk de Jong',
    '+31612345674',
    'henk@example.nl',
    'STRATENMAKER',
    false,
    true
  ),
  (
    's5555555-5555-5555-5555-555555555555',
    'Dirk Peters (ZZP)',
    '+31612345675',
    'dirk@zzp.nl',
    'MACHINIST',
    true,
    true
  )
ON CONFLICT (id) DO UPDATE SET
  full_name = EXCLUDED.full_name,
  phone = EXCLUDED.phone,
  email = EXCLUDED.email,
  functie = EXCLUDED.functie;

-- 6. Ensure test machines exist (upsert)
INSERT INTO public.machines (id, name, description, license_plate, unit, active)
VALUES
  (
    'm1111111-1111-1111-1111-111111111111',
    'Graafmachine CAT 320',
    'Rupsen graafmachine',
    'AB-123-CD',
    'HOUR',
    true
  ),
  (
    'm2222222-2222-2222-2222-222222222222',
    'Dumper Volvo A25',
    'Kiep dumper',
    'EF-456-GH',
    'HOUR',
    true
  ),
  (
    'm3333333-3333-3333-3333-333333333333',
    'Compactor Bomag',
    'Wals/compactor',
    'IJ-789-KL',
    'DAY',
    true
  )
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  license_plate = EXCLUDED.license_plate;

-- 7. Ensure rate cards exist
-- First, get the function IDs from existing functions table
DO $$
DECLARE
  v_func_voorman UUID;
  v_func_machinist UUID;
  v_func_grondwerker UUID;
  v_func_stratenmaker UUID;
BEGIN
  -- Get existing function IDs
  SELECT id INTO v_func_voorman FROM public.functions WHERE code = 'VOORMAN';
  SELECT id INTO v_func_machinist FROM public.functions WHERE code = 'MACHINIST';
  SELECT id INTO v_func_grondwerker FROM public.functions WHERE code = 'GRONDWERKER';
  SELECT id INTO v_func_stratenmaker FROM public.functions WHERE code = 'STRATENMAKER';

  -- Delete old rate cards for these functions
  DELETE FROM public.rate_cards
  WHERE function_id IN (v_func_voorman, v_func_machinist, v_func_grondwerker, v_func_stratenmaker)
  OR machine_id IN (
    'm1111111-1111-1111-1111-111111111111',
    'm2222222-2222-2222-2222-222222222222',
    'm3333333-3333-3333-3333-333333333333'
  );

  -- Insert function rates
  INSERT INTO public.rate_cards (function_id, scope, rate_hour, valid_from, valid_until)
  VALUES
    (v_func_voorman, 'GLOBAL', 75.00, '2025-01-01', '2025-12-31'),
    (v_func_machinist, 'GLOBAL', 65.00, '2025-01-01', '2025-12-31'),
    (v_func_grondwerker, 'GLOBAL', 50.00, '2025-01-01', '2025-12-31'),
    (v_func_stratenmaker, 'GLOBAL', 55.00, '2025-01-01', '2025-12-31');

  -- Insert machine rates
  INSERT INTO public.rate_cards (machine_id, scope, rate_hour, rate_day, valid_from, valid_until)
  VALUES
    ('m1111111-1111-1111-1111-111111111111', 'GLOBAL', 120.00, 800.00, '2025-01-01', '2025-12-31'),
    ('m2222222-2222-2222-2222-222222222222', 'GLOBAL', 90.00, 600.00, '2025-01-01', '2025-12-31'),
    ('m3333333-3333-3333-3333-333333333333', 'GLOBAL', 80.00, 550.00, '2025-01-01', '2025-12-31');

  RAISE NOTICE '✅ Rate cards created';
END $$;

-- 8. CREATE TIMESHEETS FOR WEEK 42
DO $$
DECLARE
  v_foreman_id UUID;
  v_func_voorman UUID;
  v_func_machinist UUID;
  v_func_grondwerker UUID;
  v_func_stratenmaker UUID;
BEGIN
  -- Get foreman user
  SELECT user_id INTO v_foreman_id
  FROM public.user_roles
  WHERE role = 'FOREMAN'
  LIMIT 1;

  IF v_foreman_id IS NULL THEN
    SELECT id INTO v_foreman_id FROM auth.users LIMIT 1;
  END IF;

  IF v_foreman_id IS NULL THEN
    RAISE EXCEPTION '⚠️  No users found! Please create a user first.';
  END IF;

  -- Get function IDs
  SELECT id INTO v_func_voorman FROM public.functions WHERE code = 'VOORMAN';
  SELECT id INTO v_func_machinist FROM public.functions WHERE code = 'MACHINIST';
  SELECT id INTO v_func_grondwerker FROM public.functions WHERE code = 'GRONDWERKER';
  SELECT id INTO v_func_stratenmaker FROM public.functions WHERE code = 'STRATENMAKER';

  RAISE NOTICE '✅ Using foreman: %', v_foreman_id;

  -- Clean up existing week 42 timesheets
  DELETE FROM public.timesheet_entries
  WHERE timesheet_id IN (
    SELECT id FROM public.timesheets
    WHERE date BETWEEN '2025-10-13' AND '2025-10-19'
  );

  DELETE FROM public.machine_usage
  WHERE timesheet_id IN (
    SELECT id FROM public.timesheets
    WHERE date BETWEEN '2025-10-13' AND '2025-10-19'
  );

  DELETE FROM public.timesheets
  WHERE date BETWEEN '2025-10-13' AND '2025-10-19';

  RAISE NOTICE '🧹 Cleaned up old week 42 timesheets';

  -- MONDAY OCT 13
  INSERT INTO public.timesheets (id, foreman_id, location_id, date, status, notes)
  VALUES (
    't1111111-1111-1111-1111-111111111111',
    v_foreman_id,
    '33333333-3333-3333-3333-333333333331',
    '2025-10-13',
    'LOCKED',
    'Maandag - Locatie Noord'
  );

  INSERT INTO public.timesheet_entries (timesheet_id, staff_id, function_id, hours_decimal, break_minutes)
  VALUES
    ('t1111111-1111-1111-1111-111111111111', 's1111111-1111-1111-1111-111111111111', v_func_voorman, 8.0, 30),
    ('t1111111-1111-1111-1111-111111111111', 's2222222-2222-2222-2222-222222222222', v_func_machinist, 8.0, 30),
    ('t1111111-1111-1111-1111-111111111111', 's3333333-3333-3333-3333-333333333333', v_func_grondwerker, 8.0, 30),
    ('t1111111-1111-1111-1111-111111111111', 's4444444-4444-4444-4444-444444444444', v_func_stratenmaker, 8.0, 30);

  INSERT INTO public.machine_usage (timesheet_id, machine_id, qty_hours)
  VALUES
    ('t1111111-1111-1111-1111-111111111111', 'm1111111-1111-1111-1111-111111111111', 8.0);

  INSERT INTO public.machine_usage (timesheet_id, machine_id, qty_days)
  VALUES
    ('t1111111-1111-1111-1111-111111111111', 'm2222222-2222-2222-2222-222222222222', 1.0);

  RAISE NOTICE '✅ Monday timesheet created';

  -- TUESDAY OCT 14
  INSERT INTO public.timesheets (id, foreman_id, location_id, date, status, notes)
  VALUES (
    't2222222-2222-2222-2222-222222222222',
    v_foreman_id,
    '33333333-3333-3333-3333-333333333332',
    '2025-10-14',
    'LOCKED',
    'Dinsdag - Locatie Zuid'
  );

  INSERT INTO public.timesheet_entries (timesheet_id, staff_id, function_id, hours_decimal, break_minutes)
  VALUES
    ('t2222222-2222-2222-2222-222222222222', 's1111111-1111-1111-1111-111111111111', v_func_voorman, 8.0, 30),
    ('t2222222-2222-2222-2222-222222222222', 's2222222-2222-2222-2222-222222222222', v_func_machinist, 8.0, 30),
    ('t2222222-2222-2222-2222-222222222222', 's5555555-5555-5555-5555-555555555555', v_func_machinist, 8.0, 30),
    ('t2222222-2222-2222-2222-222222222222', 's3333333-3333-3333-3333-333333333333', v_func_grondwerker, 8.0, 30),
    ('t2222222-2222-2222-2222-222222222222', 's4444444-4444-4444-4444-444444444444', v_func_stratenmaker, 8.0, 30);

  INSERT INTO public.machine_usage (timesheet_id, machine_id, qty_hours)
  VALUES
    ('t2222222-2222-2222-2222-222222222222', 'm1111111-1111-1111-1111-111111111111', 8.0),
    ('t2222222-2222-2222-2222-222222222222', 'm2222222-2222-2222-2222-222222222222', 8.0);

  INSERT INTO public.machine_usage (timesheet_id, machine_id, qty_days)
  VALUES
    ('t2222222-2222-2222-2222-222222222222', 'm3333333-3333-3333-3333-333333333333', 1.0);

  RAISE NOTICE '✅ Tuesday timesheet created';

  -- WEDNESDAY OCT 15
  INSERT INTO public.timesheets (id, foreman_id, location_id, date, status, notes)
  VALUES (
    't3333333-3333-3333-3333-333333333333',
    v_foreman_id,
    '33333333-3333-3333-3333-333333333331',
    '2025-10-15',
    'LOCKED',
    'Woensdag - Locatie Noord'
  );

  INSERT INTO public.timesheet_entries (timesheet_id, staff_id, function_id, hours_decimal, break_minutes)
  VALUES
    ('t3333333-3333-3333-3333-333333333333', 's1111111-1111-1111-1111-111111111111', v_func_voorman, 8.0, 30),
    ('t3333333-3333-3333-3333-333333333333', 's2222222-2222-2222-2222-222222222222', v_func_machinist, 8.0, 30),
    ('t3333333-3333-3333-3333-333333333333', 's3333333-3333-3333-3333-333333333333', v_func_grondwerker, 8.0, 30),
    ('t3333333-3333-3333-3333-333333333333', 's4444444-4444-4444-4444-444444444444', v_func_stratenmaker, 8.0, 30);

  INSERT INTO public.machine_usage (timesheet_id, machine_id, qty_hours)
  VALUES
    ('t3333333-3333-3333-3333-333333333333', 'm1111111-1111-1111-1111-111111111111', 8.0);

  INSERT INTO public.machine_usage (timesheet_id, machine_id, qty_days)
  VALUES
    ('t3333333-3333-3333-3333-333333333333', 'm3333333-3333-3333-3333-333333333333', 1.0);

  RAISE NOTICE '✅ Wednesday timesheet created';
  RAISE NOTICE '';
  RAISE NOTICE '🎉 SUCCESS! Created 3 LOCKED timesheets for week 42';
  RAISE NOTICE '   - Monday: 4 workers, 2 machines, 32 hours';
  RAISE NOTICE '   - Tuesday: 5 workers, 3 machines, 40 hours';
  RAISE NOTICE '   - Wednesday: 4 workers, 2 machines, 32 hours';
  RAISE NOTICE '';
  RAISE NOTICE '🎯 Now create weekly statement in Office portal:';
  RAISE NOTICE '   Project: Demo Klant BV - Stadsbrug Renovatie';
  RAISE NOTICE '   Year: 2025, Week: 42';
END $$;

-- Verify the result
SELECT
  '📋 CREATED TIMESHEETS' as info,
  t.date,
  l.name as location,
  COUNT(DISTINCT te.id) as entries,
  COUNT(DISTINCT mu.id) as machines,
  SUM(te.hours_decimal) as total_hours,
  t.status
FROM public.timesheets t
LEFT JOIN public.locations l ON t.location_id = l.id
LEFT JOIN public.timesheet_entries te ON t.id = te.timesheet_id
LEFT JOIN public.machine_usage mu ON t.id = mu.timesheet_id
WHERE t.date BETWEEN '2025-10-13' AND '2025-10-19'
GROUP BY t.id, t.date, l.name, t.status
ORDER BY t.date;
