-- ============================================
-- COMPLETE TEST DATA SETUP WITH USER LINKING
-- ============================================
-- This script:
-- 1. Creates all master data (clients, projects, locations, etc.)
-- 2. Finds or creates a FOREMAN user
-- 3. Links the user to staff table
-- 4. Creates 3 LOCKED timesheets for week 42

-- ============================================
-- PART 1: MASTER DATA
-- ============================================

-- 1. Client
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
  address = EXCLUDED.address;

-- 2. Project
INSERT INTO public.projects (id, client_id, name, code, description, active)
VALUES (
  '22222222-2222-2222-2222-222222222222',
  '11111111-1111-1111-1111-111111111111',
  'Stadsbrug Renovatie',
  'SBR2025',
  'Renovatie van de stadsbrug',
  true
)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  code = EXCLUDED.code;

-- 3. Locations
INSERT INTO public.locations (id, project_id, name, address, active)
VALUES
  ('33333333-3333-3333-3333-333333333331', '22222222-2222-2222-2222-222222222222', 'Locatie Noord', 'Noordstraat 123, Amsterdam', true),
  ('33333333-3333-3333-3333-333333333332', '22222222-2222-2222-2222-222222222222', 'Locatie Zuid', 'Zuidplein 456, Amsterdam', true)
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name;

-- 4. Staff members
INSERT INTO public.staff (id, full_name, phone, email, functie, external, active)
VALUES
  ('s1111111-1111-1111-1111-111111111111', 'Jan de Vries', '+31612345671', 'jan@example.nl', 'VOORMAN', false, true),
  ('s2222222-2222-2222-2222-222222222222', 'Kees Bakker', '+31612345672', 'kees@example.nl', 'MACHINIST', false, true),
  ('s3333333-3333-3333-3333-333333333333', 'Piet Smit', '+31612345673', 'piet@example.nl', 'GRONDWERKER', false, true),
  ('s4444444-4444-4444-4444-444444444444', 'Henk de Jong', '+31612345674', 'henk@example.nl', 'STRATENMAKER', false, true),
  ('s5555555-5555-5555-5555-555555555555', 'Dirk Peters (ZZP)', '+31612345675', 'dirk@zzp.nl', 'MACHINIST', true, true)
ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name;

-- 5. Machines
INSERT INTO public.machines (id, name, description, license_plate, unit, active)
VALUES
  ('m1111111-1111-1111-1111-111111111111', 'Graafmachine CAT 320', 'Rupsen graafmachine', 'AB-123-CD', 'HOUR', true),
  ('m2222222-2222-2222-2222-222222222222', 'Dumper Volvo A25', 'Kiep dumper', 'EF-456-GH', 'HOUR', true),
  ('m3333333-3333-3333-3333-333333333333', 'Compactor Bomag', 'Wals/compactor', 'IJ-789-KL', 'DAY', true)
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name;

-- 6. Rate cards
DO $$
DECLARE
  v_func_voorman UUID;
  v_func_machinist UUID;
  v_func_grondwerker UUID;
  v_func_stratenmaker UUID;
BEGIN
  -- Get function IDs
  SELECT id INTO v_func_voorman FROM public.functions WHERE code = 'VOORMAN';
  SELECT id INTO v_func_machinist FROM public.functions WHERE code = 'MACHINIST';
  SELECT id INTO v_func_grondwerker FROM public.functions WHERE code = 'GRONDWERKER';
  SELECT id INTO v_func_stratenmaker FROM public.functions WHERE code = 'STRATENMAKER';

  -- Clean old rates
  DELETE FROM public.rate_cards
  WHERE function_id IN (v_func_voorman, v_func_machinist, v_func_grondwerker, v_func_stratenmaker)
     OR machine_id IN ('m1111111-1111-1111-1111-111111111111', 'm2222222-2222-2222-2222-222222222222', 'm3333333-3333-3333-3333-333333333333');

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

  RAISE NOTICE '✅ Master data created';
END $$;

-- ============================================
-- PART 2: USER SETUP & LINKING
-- ============================================

DO $$
DECLARE
  v_user_id UUID;
  v_user_email TEXT;
  v_staff_id UUID;
  v_has_foreman_role BOOLEAN;
BEGIN
  -- Get first user from auth
  SELECT id, email INTO v_user_id, v_user_email
  FROM auth.users
  ORDER BY created_at
  LIMIT 1;

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION '❌ No users found! Please create a user via Supabase Dashboard → Authentication → Users first.';
  END IF;

  RAISE NOTICE '👤 Found user: % (%)', v_user_email, v_user_id;

  -- Check if user has FOREMAN role
  SELECT public.has_role(v_user_id, 'FOREMAN') INTO v_has_foreman_role;

  IF NOT v_has_foreman_role THEN
    -- Grant FOREMAN role
    INSERT INTO public.user_roles (user_id, role)
    VALUES (v_user_id, 'FOREMAN')
    ON CONFLICT (user_id, role) DO NOTHING;

    RAISE NOTICE '✅ Granted FOREMAN role to user';
  ELSE
    RAISE NOTICE '✅ User already has FOREMAN role';
  END IF;

  -- Check if user is linked to staff
  SELECT id INTO v_staff_id
  FROM public.staff
  WHERE user_id = v_user_id
  LIMIT 1;

  IF v_staff_id IS NULL THEN
    -- Create staff record for this user
    INSERT INTO public.staff (id, user_id, full_name, email, functie, external, active)
    VALUES (
      gen_random_uuid(),
      v_user_id,
      COALESCE((SELECT raw_user_meta_data->>'full_name' FROM auth.users WHERE id = v_user_id), 'Test Voorman'),
      v_user_email,
      'VOORMAN',
      false,
      true
    )
    RETURNING id INTO v_staff_id;

    RAISE NOTICE '✅ Created staff record: %', v_staff_id;
  ELSE
    RAISE NOTICE '✅ User already linked to staff: %', v_staff_id;
  END IF;

  -- Store staff_id for next part
  PERFORM set_config('app.current_staff_id', v_staff_id::text, false);

  RAISE NOTICE '';
  RAISE NOTICE '🎉 User setup complete!';
  RAISE NOTICE '   User ID: %', v_user_id;
  RAISE NOTICE '   Staff ID: %', v_staff_id;
  RAISE NOTICE '   Role: FOREMAN';
END $$;

-- ============================================
-- PART 3: CREATE TIMESHEETS
-- ============================================

DO $$
DECLARE
  v_staff_id UUID;
  v_func_voorman UUID;
  v_func_machinist UUID;
  v_func_grondwerker UUID;
  v_func_stratenmaker UUID;
BEGIN
  -- Get staff_id from previous step
  v_staff_id := current_setting('app.current_staff_id')::uuid;

  -- Get function IDs
  SELECT id INTO v_func_voorman FROM public.functions WHERE code = 'VOORMAN';
  SELECT id INTO v_func_machinist FROM public.functions WHERE code = 'MACHINIST';
  SELECT id INTO v_func_grondwerker FROM public.functions WHERE code = 'GRONDWERKER';
  SELECT id INTO v_func_stratenmaker FROM public.functions WHERE code = 'STRATENMAKER';

  RAISE NOTICE '🧹 Cleaning old week 42 timesheets...';

  -- Clean up old week 42 data
  DELETE FROM public.timesheet_entries WHERE timesheet_id IN (
    SELECT id FROM public.timesheets WHERE date BETWEEN '2025-10-13' AND '2025-10-19'
  );
  DELETE FROM public.machine_usage WHERE timesheet_id IN (
    SELECT id FROM public.timesheets WHERE date BETWEEN '2025-10-13' AND '2025-10-19'
  );
  DELETE FROM public.timesheets WHERE date BETWEEN '2025-10-13' AND '2025-10-19';

  RAISE NOTICE '📝 Creating timesheets...';

  -- MONDAY
  INSERT INTO public.timesheets (id, foreman_id, location_id, date, status, notes)
  VALUES ('t1111111-1111-1111-1111-111111111111', v_staff_id, '33333333-3333-3333-3333-333333333331', '2025-10-13', 'LOCKED', 'Maandag - Noord');

  INSERT INTO public.timesheet_entries (timesheet_id, staff_id, function_id, hours_decimal, break_minutes)
  VALUES
    ('t1111111-1111-1111-1111-111111111111', 's1111111-1111-1111-1111-111111111111', v_func_voorman, 8.0, 30),
    ('t1111111-1111-1111-1111-111111111111', 's2222222-2222-2222-2222-222222222222', v_func_machinist, 8.0, 30),
    ('t1111111-1111-1111-1111-111111111111', 's3333333-3333-3333-3333-333333333333', v_func_grondwerker, 8.0, 30),
    ('t1111111-1111-1111-1111-111111111111', 's4444444-4444-4444-4444-444444444444', v_func_stratenmaker, 8.0, 30);

  INSERT INTO public.machine_usage (timesheet_id, machine_id, qty_hours) VALUES ('t1111111-1111-1111-1111-111111111111', 'm1111111-1111-1111-1111-111111111111', 8.0);
  INSERT INTO public.machine_usage (timesheet_id, machine_id, qty_days) VALUES ('t1111111-1111-1111-1111-111111111111', 'm2222222-2222-2222-2222-222222222222', 1.0);

  -- TUESDAY
  INSERT INTO public.timesheets (id, foreman_id, location_id, date, status, notes)
  VALUES ('t2222222-2222-2222-2222-222222222222', v_staff_id, '33333333-3333-3333-3333-333333333332', '2025-10-14', 'LOCKED', 'Dinsdag - Zuid');

  INSERT INTO public.timesheet_entries (timesheet_id, staff_id, function_id, hours_decimal, break_minutes)
  VALUES
    ('t2222222-2222-2222-2222-222222222222', 's1111111-1111-1111-1111-111111111111', v_func_voorman, 8.0, 30),
    ('t2222222-2222-2222-2222-222222222222', 's2222222-2222-2222-2222-222222222222', v_func_machinist, 8.0, 30),
    ('t2222222-2222-2222-2222-222222222222', 's5555555-5555-5555-5555-555555555555', v_func_machinist, 8.0, 30),
    ('t2222222-2222-2222-2222-222222222222', 's3333333-3333-3333-3333-333333333333', v_func_grondwerker, 8.0, 30),
    ('t2222222-2222-2222-2222-222222222222', 's4444444-4444-4444-4444-444444444444', v_func_stratenmaker, 8.0, 30);

  INSERT INTO public.machine_usage (timesheet_id, machine_id, qty_hours) VALUES
    ('t2222222-2222-2222-2222-222222222222', 'm1111111-1111-1111-1111-111111111111', 8.0),
    ('t2222222-2222-2222-2222-222222222222', 'm2222222-2222-2222-2222-222222222222', 8.0);
  INSERT INTO public.machine_usage (timesheet_id, machine_id, qty_days) VALUES ('t2222222-2222-2222-2222-222222222222', 'm3333333-3333-3333-3333-333333333333', 1.0);

  -- WEDNESDAY
  INSERT INTO public.timesheets (id, foreman_id, location_id, date, status, notes)
  VALUES ('t3333333-3333-3333-3333-333333333333', v_staff_id, '33333333-3333-3333-3333-333333333331', '2025-10-15', 'LOCKED', 'Woensdag - Noord');

  INSERT INTO public.timesheet_entries (timesheet_id, staff_id, function_id, hours_decimal, break_minutes)
  VALUES
    ('t3333333-3333-3333-3333-333333333333', 's1111111-1111-1111-1111-111111111111', v_func_voorman, 8.0, 30),
    ('t3333333-3333-3333-3333-333333333333', 's2222222-2222-2222-2222-222222222222', v_func_machinist, 8.0, 30),
    ('t3333333-3333-3333-3333-333333333333', 's3333333-3333-3333-3333-333333333333', v_func_grondwerker, 8.0, 30),
    ('t3333333-3333-3333-3333-333333333333', 's4444444-4444-4444-4444-444444444444', v_func_stratenmaker, 8.0, 30);

  INSERT INTO public.machine_usage (timesheet_id, machine_id, qty_hours) VALUES ('t3333333-3333-3333-3333-333333333333', 'm1111111-1111-1111-1111-111111111111', 8.0);
  INSERT INTO public.machine_usage (timesheet_id, machine_id, qty_days) VALUES ('t3333333-3333-3333-3333-333333333333', 'm3333333-3333-3333-3333-333333333333', 1.0);

  RAISE NOTICE '';
  RAISE NOTICE '🎉 SUCCESS! Created 3 LOCKED timesheets for week 42';
  RAISE NOTICE '   - Monday (13 Oct): 4 workers, 2 machines, 32 hours';
  RAISE NOTICE '   - Tuesday (14 Oct): 5 workers, 3 machines, 40 hours';
  RAISE NOTICE '   - Wednesday (15 Oct): 4 workers, 2 machines, 32 hours';
  RAISE NOTICE '';
  RAISE NOTICE '🎯 Next: Create weekly statement in Office portal';
  RAISE NOTICE '   Project: Demo Klant BV - Stadsbrug Renovatie';
  RAISE NOTICE '   Year: 2025, Week: 42';
END $$;

-- Verify
SELECT
  '📋 VERIFICATION' as info,
  t.date,
  l.name as location,
  COUNT(DISTINCT te.id) as entries,
  COUNT(DISTINCT mu.id) as machines,
  SUM(te.hours_decimal) as hours,
  t.status
FROM public.timesheets t
LEFT JOIN public.locations l ON t.location_id = l.id
LEFT JOIN public.timesheet_entries te ON t.id = te.timesheet_id
LEFT JOIN public.machine_usage mu ON t.id = mu.timesheet_id
WHERE t.date BETWEEN '2025-10-13' AND '2025-10-19'
GROUP BY t.id, t.date, l.name, t.status
ORDER BY t.date;
