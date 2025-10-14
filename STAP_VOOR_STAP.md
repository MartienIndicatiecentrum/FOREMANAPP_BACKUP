# Handmatige Stap-voor-Stap Uitvoering

Voer elke stap hieronder één voor één uit in Supabase SQL Editor. Controleer na elke stap of het gelukt is voordat je doorgaat.

---

## STAP 1: Client Aanmaken

Kopieer en voer uit:

```sql
INSERT INTO public.clients (id, name, address, billing_email, contact_phone, active)
VALUES (
  '11111111-1111-1111-1111-111111111111',
  'Demo Klant BV',
  'Damstraat 1, 1012 Amsterdam',
  'factuur@demoklant.nl',
  '+31612345678',
  true
)
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name;
```

**Controleer:**
```sql
SELECT * FROM public.clients WHERE name = 'Demo Klant BV';
```

Je zou 1 rij moeten zien met "Demo Klant BV".

---

## STAP 2: Project Aanmaken

Kopieer en voer uit:

```sql
INSERT INTO public.projects (id, client_id, name, code, description, active)
VALUES (
  '22222222-2222-2222-2222-222222222222',
  '11111111-1111-1111-1111-111111111111',
  'Stadsbrug Renovatie',
  'SBR2025',
  'Renovatie van de stadsbrug',
  true
)
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, code = EXCLUDED.code;
```

**Controleer:**
```sql
SELECT * FROM public.projects WHERE code = 'SBR2025';
```

Je zou 1 rij moeten zien met project "Stadsbrug Renovatie".

---

## STAP 3: Locaties Aanmaken

Kopieer en voer uit:

```sql
INSERT INTO public.locations (id, project_id, name, address, active)
VALUES
  ('33333333-3333-3333-3333-333333333331', '22222222-2222-2222-2222-222222222222', 'Locatie Noord', 'Noordstraat 123', true),
  ('33333333-3333-3333-3333-333333333332', '22222222-2222-2222-2222-222222222222', 'Locatie Zuid', 'Zuidplein 456', true)
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name;
```

**Controleer:**
```sql
SELECT * FROM public.locations WHERE project_id = '22222222-2222-2222-2222-222222222222';
```

Je zou 2 rijen moeten zien: "Locatie Noord" en "Locatie Zuid".

---

## STAP 4: Personeel Aanmaken

Kopieer en voer uit:

```sql
INSERT INTO public.staff (id, full_name, phone, email, functie, external, active)
VALUES
  ('s1111111-1111-1111-1111-111111111111', 'Jan de Vries', '+31612345671', 'jan@example.nl', 'VOORMAN', false, true),
  ('s2222222-2222-2222-2222-222222222222', 'Kees Bakker', '+31612345672', 'kees@example.nl', 'MACHINIST', false, true),
  ('s3333333-3333-3333-3333-333333333333', 'Piet Smit', '+31612345673', 'piet@example.nl', 'GRONDWERKER', false, true),
  ('s4444444-4444-4444-4444-444444444444', 'Henk de Jong', '+31612345674', 'henk@example.nl', 'STRATENMAKER', false, true),
  ('s5555555-5555-5555-5555-555555555555', 'Dirk Peters', '+31612345675', 'dirk@zzp.nl', 'MACHINIST', true, true)
ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name;
```

**Controleer:**
```sql
SELECT full_name, functie, external FROM public.staff WHERE id LIKE 's%';
```

Je zou 5 medewerkers moeten zien.

---

## STAP 5: Machines Aanmaken

Kopieer en voer uit:

```sql
INSERT INTO public.machines (id, name, description, license_plate, unit, active)
VALUES
  ('m1111111-1111-1111-1111-111111111111', 'Graafmachine CAT 320', 'Rupsen graafmachine', 'AB-123-CD', 'HOUR', true),
  ('m2222222-2222-2222-2222-222222222222', 'Dumper Volvo A25', 'Kiep dumper', 'EF-456-GH', 'HOUR', true),
  ('m3333333-3333-3333-3333-333333333333', 'Compactor Bomag', 'Wals/compactor', 'IJ-789-KL', 'DAY', true)
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name;
```

**Controleer:**
```sql
SELECT name, unit FROM public.machines WHERE id LIKE 'm%';
```

Je zou 3 machines moeten zien.

---

## STAP 6: Tarieven Aanmaken

⚠️ **LET OP**: Deze stap gebruikt een DO block. Kopieer de **hele code** inclusief BEGIN en END.

```sql
DO $$
DECLARE
  v_f1 UUID;
  v_f2 UUID;
  v_f3 UUID;
  v_f4 UUID;
BEGIN
  -- Haal function IDs op
  SELECT id INTO v_f1 FROM public.functions WHERE code = 'VOORMAN';
  SELECT id INTO v_f2 FROM public.functions WHERE code = 'MACHINIST';
  SELECT id INTO v_f3 FROM public.functions WHERE code = 'GRONDWERKER';
  SELECT id INTO v_f4 FROM public.functions WHERE code = 'STRATENMAKER';

  -- Verwijder oude tarieven
  DELETE FROM public.rate_cards
  WHERE function_id IN (v_f1, v_f2, v_f3, v_f4)
     OR machine_id IN ('m1111111-1111-1111-1111-111111111111', 'm2222222-2222-2222-2222-222222222222', 'm3333333-3333-3333-3333-333333333333');

  -- Functie tarieven
  INSERT INTO public.rate_cards (function_id, scope, rate_hour, valid_from, valid_until)
  VALUES
    (v_f1, 'GLOBAL', 75.00, '2025-01-01', '2025-12-31'),
    (v_f2, 'GLOBAL', 65.00, '2025-01-01', '2025-12-31'),
    (v_f3, 'GLOBAL', 50.00, '2025-01-01', '2025-12-31'),
    (v_f4, 'GLOBAL', 55.00, '2025-01-01', '2025-12-31');

  -- Machine tarieven
  INSERT INTO public.rate_cards (machine_id, scope, rate_hour, rate_day, valid_from, valid_until)
  VALUES
    ('m1111111-1111-1111-1111-111111111111', 'GLOBAL', 120.00, 800.00, '2025-01-01', '2025-12-31'),
    ('m2222222-2222-2222-2222-222222222222', 'GLOBAL', 90.00, 600.00, '2025-01-01', '2025-12-31'),
    ('m3333333-3333-3333-3333-333333333333', 'GLOBAL', 80.00, 550.00, '2025-01-01', '2025-12-31');
END $$;
```

**Controleer:**
```sql
SELECT
  COALESCE(f.label, m.name) as item,
  rc.rate_hour,
  rc.rate_day
FROM public.rate_cards rc
LEFT JOIN public.functions f ON rc.function_id = f.id
LEFT JOIN public.machines m ON rc.machine_id = m.id
WHERE rc.scope = 'GLOBAL';
```

Je zou 7 tarieven moeten zien (4 functies + 3 machines).

---

## STAP 7: Jouw Gebruiker Koppelen

⚠️ **LET OP**: Deze stap koppelt jouw auth user aan de staff tabel en geeft je FOREMAN rechten.

```sql
DO $$
DECLARE
  v_user_id UUID;
  v_staff_id UUID;
BEGIN
  -- Haal jouw user op
  SELECT id INTO v_user_id FROM auth.users ORDER BY created_at LIMIT 1;

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Geen user gevonden! Maak eerst een user aan.';
  END IF;

  -- Geef FOREMAN rol
  INSERT INTO public.user_roles (user_id, role)
  VALUES (v_user_id, 'FOREMAN')
  ON CONFLICT DO NOTHING;

  -- Check of user al staff record heeft
  SELECT id INTO v_staff_id FROM public.staff WHERE user_id = v_user_id;

  IF v_staff_id IS NULL THEN
    -- Maak staff record aan
    INSERT INTO public.staff (user_id, full_name, email, functie, external, active)
    VALUES (
      v_user_id,
      'Test Voorman',
      (SELECT email FROM auth.users WHERE id = v_user_id),
      'VOORMAN',
      false,
      true
    )
    RETURNING id INTO v_staff_id;
  END IF;

  -- Bewaar voor volgende stap
  PERFORM set_config('app.test_staff_id', v_staff_id::text, false);

  RAISE NOTICE 'User setup compleet: % → Staff: %', v_user_id, v_staff_id;
END $$;
```

**Controleer:**
```sql
SELECT
  u.email,
  s.full_name,
  s.functie,
  ur.role
FROM auth.users u
LEFT JOIN public.staff s ON s.user_id = u.id
LEFT JOIN public.user_roles ur ON ur.user_id = u.id
WHERE ur.role = 'FOREMAN';
```

Je zou jouw user moeten zien met FOREMAN rol en gekoppelde staff record.

---

## STAP 8: Dagstaten Aanmaken (Week 42)

⚠️ **LET OP**: Deze stap maakt 3 LOCKED dagstaten aan. Kopieer alles.

```sql
DO $$
DECLARE
  v_staff_id UUID := current_setting('app.test_staff_id')::uuid;
  v_f1 UUID;
  v_f2 UUID;
  v_f3 UUID;
  v_f4 UUID;
BEGIN
  -- Haal function IDs op
  SELECT id INTO v_f1 FROM public.functions WHERE code = 'VOORMAN';
  SELECT id INTO v_f2 FROM public.functions WHERE code = 'MACHINIST';
  SELECT id INTO v_f3 FROM public.functions WHERE code = 'GRONDWERKER';
  SELECT id INTO v_f4 FROM public.functions WHERE code = 'STRATENMAKER';

  -- Verwijder oude dagstaten voor week 42
  DELETE FROM public.timesheet_entries
  WHERE timesheet_id IN (SELECT id FROM public.timesheets WHERE date BETWEEN '2025-10-13' AND '2025-10-19');

  DELETE FROM public.machine_usage
  WHERE timesheet_id IN (SELECT id FROM public.timesheets WHERE date BETWEEN '2025-10-13' AND '2025-10-19');

  DELETE FROM public.timesheets
  WHERE date BETWEEN '2025-10-13' AND '2025-10-19';

  -- MAANDAG
  INSERT INTO public.timesheets
  VALUES ('t1111111-1111-1111-1111-111111111111', v_staff_id, '33333333-3333-3333-3333-333333333331', '2025-10-13', 'LOCKED', 'Maandag - Noord', NOW(), NOW(), NOW());

  INSERT INTO public.timesheet_entries (timesheet_id, staff_id, function_id, hours_decimal, break_minutes)
  VALUES
    ('t1111111-1111-1111-1111-111111111111', 's1111111-1111-1111-1111-111111111111', v_f1, 8.0, 30),
    ('t1111111-1111-1111-1111-111111111111', 's2222222-2222-2222-2222-222222222222', v_f2, 8.0, 30),
    ('t1111111-1111-1111-1111-111111111111', 's3333333-3333-3333-3333-333333333333', v_f3, 8.0, 30),
    ('t1111111-1111-1111-1111-111111111111', 's4444444-4444-4444-4444-444444444444', v_f4, 8.0, 30);

  INSERT INTO public.machine_usage (timesheet_id, machine_id, qty_hours)
  VALUES ('t1111111-1111-1111-1111-111111111111', 'm1111111-1111-1111-1111-111111111111', 8.0);

  INSERT INTO public.machine_usage (timesheet_id, machine_id, qty_days)
  VALUES ('t1111111-1111-1111-1111-111111111111', 'm2222222-2222-2222-2222-222222222222', 1.0);

  -- DINSDAG
  INSERT INTO public.timesheets
  VALUES ('t2222222-2222-2222-2222-222222222222', v_staff_id, '33333333-3333-3333-3333-333333333332', '2025-10-14', 'LOCKED', 'Dinsdag - Zuid', NOW(), NOW(), NOW());

  INSERT INTO public.timesheet_entries (timesheet_id, staff_id, function_id, hours_decimal, break_minutes)
  VALUES
    ('t2222222-2222-2222-2222-222222222222', 's1111111-1111-1111-1111-111111111111', v_f1, 8.0, 30),
    ('t2222222-2222-2222-2222-222222222222', 's2222222-2222-2222-2222-222222222222', v_f2, 8.0, 30),
    ('t2222222-2222-2222-2222-222222222222', 's5555555-5555-5555-5555-555555555555', v_f2, 8.0, 30),
    ('t2222222-2222-2222-2222-222222222222', 's3333333-3333-3333-3333-333333333333', v_f3, 8.0, 30),
    ('t2222222-2222-2222-2222-222222222222', 's4444444-4444-4444-4444-444444444444', v_f4, 8.0, 30);

  INSERT INTO public.machine_usage (timesheet_id, machine_id, qty_hours)
  VALUES
    ('t2222222-2222-2222-2222-222222222222', 'm1111111-1111-1111-1111-111111111111', 8.0),
    ('t2222222-2222-2222-2222-222222222222', 'm2222222-2222-2222-2222-222222222222', 8.0);

  INSERT INTO public.machine_usage (timesheet_id, machine_id, qty_days)
  VALUES ('t2222222-2222-2222-2222-222222222222', 'm3333333-3333-3333-3333-333333333333', 1.0);

  -- WOENSDAG
  INSERT INTO public.timesheets
  VALUES ('t3333333-3333-3333-3333-333333333333', v_staff_id, '33333333-3333-3333-3333-333333333331', '2025-10-15', 'LOCKED', 'Woensdag - Noord', NOW(), NOW(), NOW());

  INSERT INTO public.timesheet_entries (timesheet_id, staff_id, function_id, hours_decimal, break_minutes)
  VALUES
    ('t3333333-3333-3333-3333-333333333333', 's1111111-1111-1111-1111-111111111111', v_f1, 8.0, 30),
    ('t3333333-3333-3333-3333-333333333333', 's2222222-2222-2222-2222-222222222222', v_f2, 8.0, 30),
    ('t3333333-3333-3333-3333-333333333333', 's3333333-3333-3333-3333-333333333333', v_f3, 8.0, 30),
    ('t3333333-3333-3333-3333-333333333333', 's4444444-4444-4444-4444-444444444444', v_f4, 8.0, 30);

  INSERT INTO public.machine_usage (timesheet_id, machine_id, qty_hours)
  VALUES ('t3333333-3333-3333-3333-333333333333', 'm1111111-1111-1111-1111-111111111111', 8.0);

  INSERT INTO public.machine_usage (timesheet_id, machine_id, qty_days)
  VALUES ('t3333333-3333-3333-3333-333333333333', 'm3333333-3333-3333-3333-333333333333', 1.0);

  RAISE NOTICE '✅ 3 dagstaten aangemaakt voor week 42';
END $$;
```

**Controleer:**
```sql
SELECT
  t.date,
  l.name as locatie,
  COUNT(te.id) as werkers,
  COUNT(mu.id) as machines,
  SUM(te.hours_decimal) as uren,
  t.status
FROM public.timesheets t
LEFT JOIN public.locations l ON t.location_id = l.id
LEFT JOIN public.timesheet_entries te ON t.id = te.timesheet_id
LEFT JOIN public.machine_usage mu ON t.id = mu.timesheet_id
WHERE t.date BETWEEN '2025-10-13' AND '2025-10-19'
GROUP BY t.id, t.date, l.name, t.status
ORDER BY t.date;
```

**Verwacht resultaat:**
```
date       | locatie        | werkers | machines | uren | status
2025-10-13 | Locatie Noord  | 4       | 2        | 32.0 | LOCKED
2025-10-14 | Locatie Zuid   | 5       | 3        | 40.0 | LOCKED
2025-10-15 | Locatie Noord  | 4       | 2        | 32.0 | LOCKED
```

---

## ✅ KLAAR!

Je hebt nu:
- ✅ 1 client: Demo Klant BV
- ✅ 1 project: Stadsbrug Renovatie
- ✅ 2 locaties: Noord & Zuid
- ✅ 5 medewerkers (incl. 1 ZZP'er)
- ✅ 3 machines
- ✅ 7 tarieven
- ✅ Jouw user gekoppeld met FOREMAN rol
- ✅ 3 LOCKED dagstaten voor week 42

## 🎯 Test Nu de Afrekenstaat Functie

1. Ga naar **Kantoorportaal** → tab **"Afrekenstaten"**
2. Selecteer:
   - Project: **Demo Klant BV - Stadsbrug Renovatie**
   - Jaar: **2025**
   - Week: **42**
3. Klik **"Afrekenstaat Aanmaken"**

Je zou nu een afrekenstaat moeten kunnen aanmaken! 🎉

---

## ⚠️ Problemen?

### Fout: "No users found"
Je moet eerst inloggen of een user hebben in Supabase. Check:
```sql
SELECT id, email FROM auth.users;
```

### Fout: "current_setting not found" bij stap 8
Voer eerst stap 7 opnieuw uit. Die stap slaat de staff_id op.

### Dagstaten niet zichtbaar
Check je RLS policies. Als FOREMAN kun je alleen je eigen dagstaten zien. Log in als OFFICE gebruiker om alle dagstaten te zien.
