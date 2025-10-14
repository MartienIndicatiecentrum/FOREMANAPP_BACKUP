-- ============================================
-- QUICK TEST DATA SETUP - SIMPLIFIED VERSION
-- ============================================
-- Execute each section step by step in Supabase SQL Editor
-- After each step, check the output before continuing

-- ============================================
-- STEP 1: Create basic master data
-- ============================================
-- Client
INSERT INTO public.clients (id, name, address, billing_email, contact_phone, active)
VALUES ('11111111-1111-1111-1111-111111111111', 'Demo Klant BV', 'Damstraat 1, 1012 Amsterdam', 'factuur@demoklant.nl', '+31612345678', true)
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name;

-- Project
INSERT INTO public.projects (id, client_id, name, code, description, active)
VALUES ('22222222-2222-2222-2222-222222222222', '11111111-1111-1111-1111-111111111111', 'Stadsbrug Renovatie', 'SBR2025', 'Renovatie van de stadsbrug', true)
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, code = EXCLUDED.code;

-- Locations
INSERT INTO public.locations (id, project_id, name, address, active) VALUES
  ('33333333-3333-3333-3333-333333333331', '22222222-2222-2222-2222-222222222222', 'Locatie Noord', 'Noordstraat 123', true),
  ('33333333-3333-3333-3333-333333333332', '22222222-2222-2222-2222-222222222222', 'Locatie Zuid', 'Zuidplein 456', true)
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name;

-- ============================================
-- STEP 2: Create staff members
-- ============================================
INSERT INTO public.staff (id, full_name, phone, email, functie, external, active) VALUES
  ('s1111111-1111-1111-1111-111111111111', 'Jan de Vries', '+31612345671', 'jan@example.nl', 'VOORMAN', false, true),
  ('s2222222-2222-2222-2222-222222222222', 'Kees Bakker', '+31612345672', 'kees@example.nl', 'MACHINIST', false, true),
  ('s3333333-3333-3333-3333-333333333333', 'Piet Smit', '+31612345673', 'piet@example.nl', 'GRONDWERKER', false, true),
  ('s4444444-4444-4444-4444-444444444444', 'Henk de Jong', '+31612345674', 'henk@example.nl', 'STRATENMAKER', false, true),
  ('s5555555-5555-5555-5555-555555555555', 'Dirk Peters', '+31612345675', 'dirk@zzp.nl', 'MACHINIST', true, true)
ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name;

-- ============================================
-- STEP 3: Create machines
-- ============================================
INSERT INTO public.machines (id, name, description, license_plate, unit, active) VALUES
  ('m1111111-1111-1111-1111-111111111111', 'Graafmachine CAT 320', 'Rupsen graafmachine', 'AB-123-CD', 'HOUR', true),
  ('m2222222-2222-2222-2222-222222222222', 'Dumper Volvo A25', 'Kiep dumper', 'EF-456-GH', 'HOUR', true),
  ('m3333333-3333-3333-3333-333333333333', 'Compactor Bomag', 'Wals/compactor', 'IJ-789-KL', 'DAY', true)
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name;

-- ============================================
-- STEP 4: Create rate cards
-- ============================================
DO $$
DECLARE
  v_f1 UUID; v_f2 UUID; v_f3 UUID; v_f4 UUID;
BEGIN
  SELECT id INTO v_f1 FROM public.functions WHERE code = 'VOORMAN';
  SELECT id INTO v_f2 FROM public.functions WHERE code = 'MACHINIST';
  SELECT id INTO v_f3 FROM public.functions WHERE code = 'GRONDWERKER';
  SELECT id INTO v_f4 FROM public.functions WHERE code = 'STRATENMAKER';

  DELETE FROM public.rate_cards WHERE function_id IN (v_f1, v_f2, v_f3, v_f4) OR machine_id IN ('m1111111-1111-1111-1111-111111111111', 'm2222222-2222-2222-2222-222222222222', 'm3333333-3333-3333-3333-333333333333');

  INSERT INTO public.rate_cards (function_id, scope, rate_hour, valid_from, valid_until) VALUES
    (v_f1, 'GLOBAL', 75.00, '2025-01-01', '2025-12-31'),
    (v_f2, 'GLOBAL', 65.00, '2025-01-01', '2025-12-31'),
    (v_f3, 'GLOBAL', 50.00, '2025-01-01', '2025-12-31'),
    (v_f4, 'GLOBAL', 55.00, '2025-01-01', '2025-12-31');

  INSERT INTO public.rate_cards (machine_id, scope, rate_hour, rate_day, valid_from, valid_until) VALUES
    ('m1111111-1111-1111-1111-111111111111', 'GLOBAL', 120.00, 800.00, '2025-01-01', '2025-12-31'),
    ('m2222222-2222-2222-2222-222222222222', 'GLOBAL', 90.00, 600.00, '2025-01-01', '2025-12-31'),
    ('m3333333-3333-3333-3333-333333333333', 'GLOBAL', 80.00, 550.00, '2025-01-01', '2025-12-31');
END $$;

-- ============================================
-- STEP 5: Setup your user (IMPORTANT!)
-- ============================================
DO $$
DECLARE
  v_user_id UUID;
  v_staff_id UUID;
BEGIN
  -- Get your user
  SELECT id INTO v_user_id FROM auth.users ORDER BY created_at LIMIT 1;

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'No user found! Create user first.';
  END IF;

  -- Give FOREMAN role
  INSERT INTO public.user_roles (user_id, role) VALUES (v_user_id, 'FOREMAN') ON CONFLICT DO NOTHING;

  -- Check if user has staff record
  SELECT id INTO v_staff_id FROM public.staff WHERE user_id = v_user_id;

  IF v_staff_id IS NULL THEN
    -- Create staff record
    INSERT INTO public.staff (user_id, full_name, email, functie, external, active)
    VALUES (v_user_id, 'Test Voorman', (SELECT email FROM auth.users WHERE id = v_user_id), 'VOORMAN', false, true)
    RETURNING id INTO v_staff_id;
  END IF;

  -- Save for next step
  PERFORM set_config('app.test_staff_id', v_staff_id::text, false);

  RAISE NOTICE 'User setup: % → Staff: %', v_user_id, v_staff_id;
END $$;

-- ============================================
-- STEP 6: Create timesheets for week 42
-- ============================================
DO $$
DECLARE
  v_staff_id UUID := current_setting('app.test_staff_id')::uuid;
  v_f1 UUID; v_f2 UUID; v_f3 UUID; v_f4 UUID;
BEGIN
  -- Get functions
  SELECT id INTO v_f1 FROM public.functions WHERE code = 'VOORMAN';
  SELECT id INTO v_f2 FROM public.functions WHERE code = 'MACHINIST';
  SELECT id INTO v_f3 FROM public.functions WHERE code = 'GRONDWERKER';
  SELECT id INTO v_f4 FROM public.functions WHERE code = 'STRATENMAKER';

  -- Clean old data
  DELETE FROM public.timesheet_entries WHERE timesheet_id IN (SELECT id FROM public.timesheets WHERE date BETWEEN '2025-10-13' AND '2025-10-19');
  DELETE FROM public.machine_usage WHERE timesheet_id IN (SELECT id FROM public.timesheets WHERE date BETWEEN '2025-10-13' AND '2025-10-19');
  DELETE FROM public.timesheets WHERE date BETWEEN '2025-10-13' AND '2025-10-19';

  -- MONDAY
  INSERT INTO public.timesheets VALUES ('t1111111-1111-1111-1111-111111111111', v_staff_id, '33333333-3333-3333-3333-333333333331', '2025-10-13', 'LOCKED', 'Maandag - Noord', NOW(), NOW(), NOW());
  INSERT INTO public.timesheet_entries (timesheet_id, staff_id, function_id, hours_decimal, break_minutes) VALUES
    ('t1111111-1111-1111-1111-111111111111', 's1111111-1111-1111-1111-111111111111', v_f1, 8.0, 30),
    ('t1111111-1111-1111-1111-111111111111', 's2222222-2222-2222-2222-222222222222', v_f2, 8.0, 30),
    ('t1111111-1111-1111-1111-111111111111', 's3333333-3333-3333-3333-333333333333', v_f3, 8.0, 30),
    ('t1111111-1111-1111-1111-111111111111', 's4444444-4444-4444-4444-444444444444', v_f4, 8.0, 30);
  INSERT INTO public.machine_usage (timesheet_id, machine_id, qty_hours) VALUES ('t1111111-1111-1111-1111-111111111111', 'm1111111-1111-1111-1111-111111111111', 8.0);
  INSERT INTO public.machine_usage (timesheet_id, machine_id, qty_days) VALUES ('t1111111-1111-1111-1111-111111111111', 'm2222222-2222-2222-2222-222222222222', 1.0);

  -- TUESDAY
  INSERT INTO public.timesheets VALUES ('t2222222-2222-2222-2222-222222222222', v_staff_id, '33333333-3333-3333-3333-333333333332', '2025-10-14', 'LOCKED', 'Dinsdag - Zuid', NOW(), NOW(), NOW());
  INSERT INTO public.timesheet_entries (timesheet_id, staff_id, function_id, hours_decimal, break_minutes) VALUES
    ('t2222222-2222-2222-2222-222222222222', 's1111111-1111-1111-1111-111111111111', v_f1, 8.0, 30),
    ('t2222222-2222-2222-2222-222222222222', 's2222222-2222-2222-2222-222222222222', v_f2, 8.0, 30),
    ('t2222222-2222-2222-2222-222222222222', 's5555555-5555-5555-5555-555555555555', v_f2, 8.0, 30),
    ('t2222222-2222-2222-2222-222222222222', 's3333333-3333-3333-3333-333333333333', v_f3, 8.0, 30),
    ('t2222222-2222-2222-2222-222222222222', 's4444444-4444-4444-4444-444444444444', v_f4, 8.0, 30);
  INSERT INTO public.machine_usage (timesheet_id, machine_id, qty_hours) VALUES ('t2222222-2222-2222-2222-222222222222', 'm1111111-1111-1111-1111-111111111111', 8.0), ('t2222222-2222-2222-2222-222222222222', 'm2222222-2222-2222-2222-222222222222', 8.0);
  INSERT INTO public.machine_usage (timesheet_id, machine_id, qty_days) VALUES ('t2222222-2222-2222-2222-222222222222', 'm3333333-3333-3333-3333-333333333333', 1.0);

  -- WEDNESDAY
  INSERT INTO public.timesheets VALUES ('t3333333-3333-3333-3333-333333333333', v_staff_id, '33333333-3333-3333-3333-333333333331', '2025-10-15', 'LOCKED', 'Woensdag - Noord', NOW(), NOW(), NOW());
  INSERT INTO public.timesheet_entries (timesheet_id, staff_id, function_id, hours_decimal, break_minutes) VALUES
    ('t3333333-3333-3333-3333-333333333333', 's1111111-1111-1111-1111-111111111111', v_f1, 8.0, 30),
    ('t3333333-3333-3333-3333-333333333333', 's2222222-2222-2222-2222-222222222222', v_f2, 8.0, 30),
    ('t3333333-3333-3333-3333-333333333333', 's3333333-3333-3333-3333-333333333333', v_f3, 8.0, 30),
    ('t3333333-3333-3333-3333-333333333333', 's4444444-4444-4444-4444-444444444444', v_f4, 8.0, 30);
  INSERT INTO public.machine_usage (timesheet_id, machine_id, qty_hours) VALUES ('t3333333-3333-3333-3333-333333333333', 'm1111111-1111-1111-1111-111111111111', 8.0);
  INSERT INTO public.machine_usage (timesheet_id, machine_id, qty_days) VALUES ('t3333333-3333-3333-3333-333333333333', 'm3333333-3333-3333-3333-333333333333', 1.0);

  RAISE NOTICE '✅ Created 3 timesheets for week 42';
END $$;

-- ============================================
-- STEP 7: Verify what was created
-- ============================================
SELECT t.date, l.name as location, COUNT(te.id) as workers, COUNT(mu.id) as machines, SUM(te.hours_decimal) as hours, t.status
FROM public.timesheets t
LEFT JOIN public.locations l ON t.location_id = l.id
LEFT JOIN public.timesheet_entries te ON t.id = te.timesheet_id
LEFT JOIN public.machine_usage mu ON t.id = mu.timesheet_id
WHERE t.date BETWEEN '2025-10-13' AND '2025-10-19'
GROUP BY t.id, t.date, l.name, t.status
ORDER BY t.date;
