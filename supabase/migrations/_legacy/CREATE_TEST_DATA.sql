-- ============================================
-- 🎯 COMPLETE TEST DATA GENERATOR
-- ============================================
-- Dit script maakt een complete testomgeving aan
-- voor het testen van de afrekenstaat functionaliteit
-- ============================================

-- ============================================
-- 1. CLEANUP (Optioneel - verwijder oude test data)
-- ============================================
DO $$
BEGIN
  -- Verwijder oude test timesheets
  DELETE FROM voorman.timesheet_entries WHERE timesheet_id IN (
    SELECT id FROM voorman.timesheets WHERE date BETWEEN '2025-10-13' AND '2025-10-19'
  );
  DELETE FROM voorman.machine_usage WHERE timesheet_id IN (
    SELECT id FROM voorman.timesheets WHERE date BETWEEN '2025-10-13' AND '2025-10-19'
  );
  DELETE FROM voorman.timesheets WHERE date BETWEEN '2025-10-13' AND '2025-10-19';

  RAISE NOTICE 'Cleanup completed';
END $$;

-- ============================================
-- 2. CHECK EXISTING DATA
-- ============================================
DO $$
DECLARE
  v_client_count INT;
  v_project_count INT;
  v_location_count INT;
  v_staff_count INT;
  v_machine_count INT;
  v_function_count INT;
BEGIN
  SELECT COUNT(*) INTO v_client_count FROM public.clients;
  SELECT COUNT(*) INTO v_project_count FROM public.projects;
  SELECT COUNT(*) INTO v_location_count FROM public.locations;
  SELECT COUNT(*) INTO v_staff_count FROM public.staff;
  SELECT COUNT(*) INTO v_machine_count FROM public.machines;
  SELECT COUNT(*) INTO v_function_count FROM public.functions;

  RAISE NOTICE '📊 Current database state:';
  RAISE NOTICE '   Clients: %', v_client_count;
  RAISE NOTICE '   Projects: %', v_project_count;
  RAISE NOTICE '   Locations: %', v_location_count;
  RAISE NOTICE '   Staff: %', v_staff_count;
  RAISE NOTICE '   Machines: %', v_machine_count;
  RAISE NOTICE '   Functions: %', v_function_count;
END $$;

-- ============================================
-- 3. CREATE TEST CLIENT (if not exists)
-- ============================================
INSERT INTO public.clients (id, name, contact_person, phone, email, active)
VALUES (
  '11111111-1111-1111-1111-111111111111',
  'Demo Klant BV',
  'Piet Jansen',
  '+31612345678',
  'piet@demoklant.nl',
  true
)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  contact_person = EXCLUDED.contact_person,
  phone = EXCLUDED.phone,
  email = EXCLUDED.email,
  active = EXCLUDED.active;

-- ============================================
-- 4. CREATE TEST PROJECT
-- ============================================
INSERT INTO public.projects (id, client_id, name, description, start_date, active)
VALUES (
  '22222222-2222-2222-2222-222222222222',
  '11111111-1111-1111-1111-111111111111',
  'Stadsbrug Renovatie',
  'Renovatie van de stadsbrug in het centrum',
  '2025-10-01',
  true
)
ON CONFLICT (id) DO UPDATE SET
  client_id = EXCLUDED.client_id,
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  start_date = EXCLUDED.start_date,
  active = EXCLUDED.active;

-- ============================================
-- 5. CREATE TEST LOCATIONS
-- ============================================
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
  project_id = EXCLUDED.project_id,
  name = EXCLUDED.name,
  address = EXCLUDED.address,
  active = EXCLUDED.active;

-- ============================================
-- 6. CREATE STAFF WITH FUNCTIONS
-- ============================================
-- Zorg dat functions bestaan
INSERT INTO public.functions (id, label, description)
VALUES
  ('f1111111-1111-1111-1111-111111111111', 'VOORMAN', 'Voorman'),
  ('f2222222-2222-2222-2222-222222222222', 'MACHINIST', 'Machinist'),
  ('f3333333-3333-3333-3333-333333333333', 'GRONDWERKER', 'Grondwerker'),
  ('f4444444-4444-4444-4444-444444444444', 'STRATENMAKER', 'Stratenmaker')
ON CONFLICT (id) DO UPDATE SET
  label = EXCLUDED.label,
  description = EXCLUDED.description;

-- Maak test medewerkers aan
INSERT INTO public.staff (id, full_name, phone, email, functie, is_zzp, active)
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
  functie = EXCLUDED.functie,
  is_zzp = EXCLUDED.is_zzp,
  active = EXCLUDED.active;

-- ============================================
-- 7. CREATE MACHINES
-- ============================================
INSERT INTO public.machines (id, name, type, license_plate, active)
VALUES
  (
    'm1111111-1111-1111-1111-111111111111',
    'Graafmachine CAT 320',
    'Graafmachine',
    'AB-123-CD',
    true
  ),
  (
    'm2222222-2222-2222-2222-222222222222',
    'Dumper Volvo A25',
    'Dumper',
    'EF-456-GH',
    true
  ),
  (
    'm3333333-3333-3333-3333-333333333333',
    'Compactor Bomag',
    'Wals',
    'IJ-789-KL',
    true
  )
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  type = EXCLUDED.type,
  license_plate = EXCLUDED.license_plate,
  active = EXCLUDED.active;

-- ============================================
-- 8. CREATE RATE CARDS (GLOBAL RATES)
-- ============================================
-- Functie tarieven (per uur)
INSERT INTO public.rate_cards (
  function_id,
  machine_id,
  scope,
  scope_id,
  rate_hour,
  rate_day,
  valid_from,
  valid_to
)
VALUES
  -- VOORMAN: €75/uur
  (
    'f1111111-1111-1111-1111-111111111111',
    NULL,
    'GLOBAL',
    NULL,
    75.00,
    NULL,
    '2025-01-01',
    '2025-12-31'
  ),
  -- MACHINIST: €65/uur
  (
    'f2222222-2222-2222-2222-222222222222',
    NULL,
    'GLOBAL',
    NULL,
    65.00,
    NULL,
    '2025-01-01',
    '2025-12-31'
  ),
  -- GRONDWERKER: €50/uur
  (
    'f3333333-3333-3333-3333-333333333333',
    NULL,
    'GLOBAL',
    NULL,
    50.00,
    NULL,
    '2025-01-01',
    '2025-12-31'
  ),
  -- STRATENMAKER: €55/uur
  (
    'f4444444-4444-4444-4444-444444444444',
    NULL,
    'GLOBAL',
    NULL,
    55.00,
    NULL,
    '2025-01-01',
    '2025-12-31'
  )
ON CONFLICT DO NOTHING;

-- Machine tarieven (per uur en per dag)
INSERT INTO public.rate_cards (
  function_id,
  machine_id,
  scope,
  scope_id,
  rate_hour,
  rate_day,
  valid_from,
  valid_to
)
VALUES
  -- Graafmachine: €120/uur of €800/dag
  (
    NULL,
    'm1111111-1111-1111-1111-111111111111',
    'GLOBAL',
    NULL,
    120.00,
    800.00,
    '2025-01-01',
    '2025-12-31'
  ),
  -- Dumper: €90/uur of €600/dag
  (
    NULL,
    'm2222222-2222-2222-2222-222222222222',
    'GLOBAL',
    NULL,
    90.00,
    600.00,
    '2025-01-01',
    '2025-12-31'
  ),
  -- Compactor: €80/uur of €550/dag
  (
    NULL,
    'm3333333-3333-3333-3333-333333333333',
    'GLOBAL',
    NULL,
    80.00,
    550.00,
    '2025-01-01',
    '2025-12-31'
  )
ON CONFLICT DO NOTHING;

-- ============================================
-- 9. GET FOREMAN USER ID (from auth)
-- ============================================
-- We need a real foreman_id from the auth system
-- For now, we'll create a placeholder variable

DO $$
DECLARE
  v_foreman_id UUID;
  v_timesheet_id_1 UUID;
  v_timesheet_id_2 UUID;
  v_timesheet_id_3 UUID;
  v_function_voorman UUID;
  v_function_machinist UUID;
  v_function_grondwerker UUID;
  v_function_stratenmaker UUID;
BEGIN
  -- Try to get a FOREMAN user from profiles/user_roles
  SELECT p.id INTO v_foreman_id
  FROM public.profiles p
  JOIN public.user_roles ur ON p.id = ur.user_id
  WHERE ur.role = 'FOREMAN'
  LIMIT 1;

  -- If no foreman exists, use first user or create placeholder
  IF v_foreman_id IS NULL THEN
    SELECT id INTO v_foreman_id FROM auth.users LIMIT 1;
  END IF;

  -- If still no user, create a placeholder UUID
  IF v_foreman_id IS NULL THEN
    v_foreman_id := '99999999-9999-9999-9999-999999999999';
    RAISE NOTICE '⚠️  No foreman user found! Using placeholder UUID: %', v_foreman_id;
  ELSE
    RAISE NOTICE '✅ Using foreman user: %', v_foreman_id;
  END IF;

  -- Get function IDs
  v_function_voorman := 'f1111111-1111-1111-1111-111111111111';
  v_function_machinist := 'f2222222-2222-2222-2222-222222222222';
  v_function_grondwerker := 'f3333333-3333-3333-3333-333333333333';
  v_function_stratenmaker := 'f4444444-4444-4444-4444-444444444444';

  -- ============================================
  -- 10. CREATE TIMESHEETS FOR WEEK 42 (2025)
  -- ============================================

  -- MAANDAG 13 oktober 2025 - Locatie Noord
  INSERT INTO voorman.timesheets (
    id,
    foreman_id,
    location_id,
    date,
    status,
    notes,
    created_at,
    updated_at
  )
  VALUES (
    't1111111-1111-1111-1111-111111111111',
    v_foreman_id,
    '33333333-3333-3333-3333-333333333331',
    '2025-10-13',
    'LOCKED',
    'Eerste werkdag van de week - Noord',
    NOW(),
    NOW()
  )
  ON CONFLICT (id) DO UPDATE SET
    status = 'LOCKED',
    updated_at = NOW()
  RETURNING id INTO v_timesheet_id_1;

  -- Entries voor Maandag
  INSERT INTO voorman.timesheet_entries (
    timesheet_id, staff_id, function_id, hours_decimal, break_minutes
  )
  VALUES
    (v_timesheet_id_1, 's1111111-1111-1111-1111-111111111111', v_function_voorman, 8.0, 30),      -- Jan (Voorman)
    (v_timesheet_id_1, 's2222222-2222-2222-2222-222222222222', v_function_machinist, 8.0, 30),    -- Kees (Machinist)
    (v_timesheet_id_1, 's3333333-3333-3333-3333-333333333333', v_function_grondwerker, 8.0, 30),  -- Piet (Grondwerker)
    (v_timesheet_id_1, 's4444444-4444-4444-4444-444444444444', v_function_stratenmaker, 8.0, 30)  -- Henk (Stratenmaker)
  ON CONFLICT DO NOTHING;

  -- Machine gebruik voor Maandag
  INSERT INTO voorman.machine_usage (
    timesheet_id, machine_id, staff_id, qty_hours, qty_days
  )
  VALUES
    (v_timesheet_id_1, 'm1111111-1111-1111-1111-111111111111', 's2222222-2222-2222-2222-222222222222', 8.0, NULL),  -- Graafmachine (Kees)
    (v_timesheet_id_1, 'm2222222-2222-2222-2222-222222222222', NULL, NULL, 1.0)  -- Dumper (standalone)
  ON CONFLICT DO NOTHING;

  -- DINSDAG 14 oktober 2025 - Locatie Zuid
  INSERT INTO voorman.timesheets (
    id,
    foreman_id,
    location_id,
    date,
    status,
    notes,
    created_at,
    updated_at
  )
  VALUES (
    't2222222-2222-2222-2222-222222222222',
    v_foreman_id,
    '33333333-3333-3333-3333-333333333332',
    '2025-10-14',
    'LOCKED',
    'Werk verplaatst naar Zuid locatie',
    NOW(),
    NOW()
  )
  ON CONFLICT (id) DO UPDATE SET
    status = 'LOCKED',
    updated_at = NOW()
  RETURNING id INTO v_timesheet_id_2;

  -- Entries voor Dinsdag
  INSERT INTO voorman.timesheet_entries (
    timesheet_id, staff_id, function_id, hours_decimal, break_minutes
  )
  VALUES
    (v_timesheet_id_2, 's1111111-1111-1111-1111-111111111111', v_function_voorman, 8.0, 30),
    (v_timesheet_id_2, 's2222222-2222-2222-2222-222222222222', v_function_machinist, 8.0, 30),
    (v_timesheet_id_2, 's5555555-5555-5555-5555-555555555555', v_function_machinist, 8.0, 30),    -- Dirk (ZZP Machinist)
    (v_timesheet_id_2, 's3333333-3333-3333-3333-333333333333', v_function_grondwerker, 8.0, 30),
    (v_timesheet_id_2, 's4444444-4444-4444-4444-444444444444', v_function_stratenmaker, 8.0, 30)
  ON CONFLICT DO NOTHING;

  -- Machine gebruik voor Dinsdag
  INSERT INTO voorman.machine_usage (
    timesheet_id, machine_id, staff_id, qty_hours, qty_days
  )
  VALUES
    (v_timesheet_id_2, 'm1111111-1111-1111-1111-111111111111', 's2222222-2222-2222-2222-222222222222', 8.0, NULL),
    (v_timesheet_id_2, 'm2222222-2222-2222-2222-222222222222', 's5555555-5555-5555-5555-555555555555', 8.0, NULL),
    (v_timesheet_id_2, 'm3333333-3333-3333-3333-333333333333', NULL, NULL, 1.0)  -- Compactor (standalone)
  ON CONFLICT DO NOTHING;

  -- WOENSDAG 15 oktober 2025 - Locatie Noord
  INSERT INTO voorman.timesheets (
    id,
    foreman_id,
    location_id,
    date,
    status,
    notes,
    created_at,
    updated_at
  )
  VALUES (
    't3333333-3333-3333-3333-333333333333',
    v_foreman_id,
    '33333333-3333-3333-3333-333333333331',
    '2025-10-15',
    'LOCKED',
    'Terug naar Noord locatie',
    NOW(),
    NOW()
  )
  ON CONFLICT (id) DO UPDATE SET
    status = 'LOCKED',
    updated_at = NOW()
  RETURNING id INTO v_timesheet_id_3;

  -- Entries voor Woensdag
  INSERT INTO voorman.timesheet_entries (
    timesheet_id, staff_id, function_id, hours_decimal, break_minutes
  )
  VALUES
    (v_timesheet_id_3, 's1111111-1111-1111-1111-111111111111', v_function_voorman, 8.0, 30),
    (v_timesheet_id_3, 's2222222-2222-2222-2222-222222222222', v_function_machinist, 8.0, 30),
    (v_timesheet_id_3, 's3333333-3333-3333-3333-333333333333', v_function_grondwerker, 8.0, 30),
    (v_timesheet_id_3, 's4444444-4444-4444-4444-444444444444', v_function_stratenmaker, 8.0, 30)
  ON CONFLICT DO NOTHING;

  -- Machine gebruik voor Woensdag
  INSERT INTO voorman.machine_usage (
    timesheet_id, machine_id, staff_id, qty_hours, qty_days
  )
  VALUES
    (v_timesheet_id_3, 'm1111111-1111-1111-1111-111111111111', 's2222222-2222-2222-2222-222222222222', 8.0, NULL),
    (v_timesheet_id_3, 'm3333333-3333-3333-3333-333333333333', NULL, NULL, 1.0)
  ON CONFLICT DO NOTHING;

  RAISE NOTICE '✅ Created 3 LOCKED timesheets for week 42 (Oct 13-15, 2025)';
  RAISE NOTICE '   - Timesheet 1: % (Monday - Noord)', v_timesheet_id_1;
  RAISE NOTICE '   - Timesheet 2: % (Tuesday - Zuid)', v_timesheet_id_2;
  RAISE NOTICE '   - Timesheet 3: % (Wednesday - Noord)', v_timesheet_id_3;
END $$;

-- ============================================
-- 11. VERIFY DATA
-- ============================================
DO $$
DECLARE
  v_timesheet_count INT;
  v_entry_count INT;
  v_machine_count INT;
  v_total_hours NUMERIC;
BEGIN
  -- Count timesheets
  SELECT COUNT(*) INTO v_timesheet_count
  FROM voorman.timesheets
  WHERE date BETWEEN '2025-10-13' AND '2025-10-19'
    AND status = 'LOCKED';

  -- Count entries
  SELECT COUNT(*) INTO v_entry_count
  FROM voorman.timesheet_entries te
  JOIN voorman.timesheets t ON te.timesheet_id = t.id
  WHERE t.date BETWEEN '2025-10-13' AND '2025-10-19';

  -- Count machine usage
  SELECT COUNT(*) INTO v_machine_count
  FROM voorman.machine_usage mu
  JOIN voorman.timesheets t ON mu.timesheet_id = t.id
  WHERE t.date BETWEEN '2025-10-13' AND '2025-10-19';

  -- Calculate total hours
  SELECT COALESCE(SUM(hours_decimal), 0) INTO v_total_hours
  FROM voorman.timesheet_entries te
  JOIN voorman.timesheets t ON te.timesheet_id = t.id
  WHERE t.date BETWEEN '2025-10-13' AND '2025-10-19';

  RAISE NOTICE '';
  RAISE NOTICE '📊 VERIFICATION RESULTS:';
  RAISE NOTICE '   ✅ Locked Timesheets: %', v_timesheet_count;
  RAISE NOTICE '   ✅ Timesheet Entries: %', v_entry_count;
  RAISE NOTICE '   ✅ Machine Usage Records: %', v_machine_count;
  RAISE NOTICE '   ✅ Total Hours: %', v_total_hours;
  RAISE NOTICE '';

  IF v_timesheet_count > 0 THEN
    RAISE NOTICE '🎉 SUCCESS! You can now generate weekly statements for week 42 (2025)';
  ELSE
    RAISE NOTICE '⚠️  WARNING: No locked timesheets found!';
  END IF;
END $$;

-- ============================================
-- 12. DISPLAY TEST DATA SUMMARY
-- ============================================
SELECT
  '📋 TIMESHEETS FOR WEEK 42' as section,
  t.date,
  l.name as location,
  COUNT(te.id) as workers,
  SUM(te.hours_decimal) as total_hours,
  t.status
FROM voorman.timesheets t
JOIN public.locations l ON t.location_id = l.id
LEFT JOIN voorman.timesheet_entries te ON t.id = te.timesheet_id
WHERE t.date BETWEEN '2025-10-13' AND '2025-10-19'
GROUP BY t.id, t.date, l.name, t.status
ORDER BY t.date;
