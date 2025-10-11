# ⚠️ DATABASE REBUILD INSTRUCTIES - LEES DIT EERST!

## 🚨 WAARSCHUWING: DATA VERLIES!

**VOORDAT JE BEGINT:**
- ✋ Een database rebuild verwijdert **ALLE bestaande data**
- 🗑️ Alle clients, projecten, locaties, medewerkers, dagstaten worden **PERMANENT VERWIJDERD**
- 💾 Maak eerst een **backup** als je data wilt behouden!

---

## 📊 TWEE OPTIES

### ✅ **OPTIE 1: VEILIG - SQL Script via Dashboard** (AANBEVOLEN)

**Stappen:**
1. Open Supabase Dashboard: https://supabase.com/dashboard
2. Login en selecteer je project
3. Ga naar **SQL Editor** (links in menu)
4. Open het bestand: `DATABASE-COMPLETE-REBUILD.sql`
5. Kopieer de VOLLEDIGE inhoud
6. Plak in SQL Editor
7. Klik **RUN** (rechtsonder, groene knop)
8. Wacht tot script klaar is (~30 seconden)
9. ✅ Klaar!

**Voordelen:**
- 👁️ Je ziet precies wat er gebeurt
- ⏸️ Je kunt stoppen wanneer je wilt
- 🔍 Je ziet direct fouten
- 💾 Je kunt eerst backup maken via dashboard

---

### ⚡ **OPTIE 2: SNEL - Via Supabase CLI**

⚠️ **LET OP:** Dit is GEVAARLIJK als je project ID's niet overeenkomen!

**Probleem gedetecteerd:**
- `.env` heeft project ID: `pwdoejfodjommxskqvsn`
- `supabase/config.toml` heeft: `jhplvrweyvwymaygtpgd`
- **Deze komen NIET overeen!** ⚠️

**Fix eerst:**
```bash
# 1. Check welk project actief is
cd "C:\COMPASS ENG VERCEL BUILD\VOORMANAPP\build-work-flow\foremanapp"
supabase projects list

# 2. Link naar het juiste project (pwdoejfodjommxskqvsn)
supabase link --project-ref pwdoejfodjommxskqvsn

# 3. Reset database (VERWIJDERT ALLE DATA!)
supabase db reset --linked

# 4. Push migraties
supabase db push
```

**Voordelen:**
- ⚡ Sneller
- 🔄 Automatisch
- 📦 Inclusief seeds (indien aanwezig)

**Nadelen:**
- ⚠️ Gevaarlijk als project ID verkeerd is
- 🗑️ Verwijdert ALLE data zonder confirm
- ❌ Moeilijk te stoppen als iets misgaat

---

## 🛡️ VEILIGE ALTERNATIEF: ALLEEN PROBLEMATISCHE TABELLEN REBUILDEN

Als je **data wilt behouden**, gebruik dan dit script:

```sql
-- Alleen timesheets en gerelateerde tabellen rebuilden
-- Dit behoudt clients, projects, locations, staff, machines, functions

-- Stap 1: Verwijder bestaande timesheets en gerelateerde data
DROP TABLE IF EXISTS public.machine_usage CASCADE;
DROP TABLE IF EXISTS public.timesheet_entries CASCADE;
DROP TABLE IF EXISTS public.timesheets CASCADE;

-- Stap 2: Hermaak timesheets tabel (ZONDER unique constraint!)
CREATE TABLE public.timesheets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  date DATE NOT NULL,
  location_id UUID NOT NULL,
  foreman_id UUID NOT NULL,
  status public.timesheet_status DEFAULT 'DRAFT',
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  submitted_at TIMESTAMPTZ
  -- NOTE: Geen UNIQUE(date, location_id) constraint!
);

-- Stap 3: Hermaak timesheet_entries tabel (met overtime support)
CREATE TABLE public.timesheet_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  timesheet_id UUID NOT NULL,
  staff_id UUID NOT NULL,
  function_id UUID NOT NULL,
  hours_decimal DECIMAL(5,2) NOT NULL CHECK (hours_decimal >= 0 AND hours_decimal <= 24),
  break_minutes INTEGER DEFAULT 0,
  notes TEXT,
  overtime_enabled BOOLEAN DEFAULT false,
  overtime_day public.day_of_week,
  overtime_hours DECIMAL(5,2) CHECK (overtime_hours IS NULL OR (overtime_hours >= 0 AND overtime_hours <= 24)),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Stap 4: Hermaak machine_usage tabel
CREATE TABLE public.machine_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  timesheet_id UUID NOT NULL,
  machine_id UUID NOT NULL,
  qty_hours DECIMAL(5,2),
  qty_days DECIMAL(5,2),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Stap 5: Foreign keys toevoegen
ALTER TABLE public.timesheets
  ADD CONSTRAINT timesheets_location_id_fkey
  FOREIGN KEY (location_id) REFERENCES public.locations(id) ON DELETE CASCADE;

ALTER TABLE public.timesheets
  ADD CONSTRAINT timesheets_foreman_id_fkey
  FOREIGN KEY (foreman_id) REFERENCES auth.users(id) ON DELETE SET NULL;

ALTER TABLE public.timesheet_entries
  ADD CONSTRAINT timesheet_entries_timesheet_id_fkey
  FOREIGN KEY (timesheet_id) REFERENCES public.timesheets(id) ON DELETE CASCADE;

ALTER TABLE public.timesheet_entries
  ADD CONSTRAINT timesheet_entries_staff_id_fkey
  FOREIGN KEY (staff_id) REFERENCES public.staff(id) ON DELETE CASCADE;

ALTER TABLE public.timesheet_entries
  ADD CONSTRAINT timesheet_entries_function_id_fkey
  FOREIGN KEY (function_id) REFERENCES public.functions(id) ON DELETE SET NULL;

ALTER TABLE public.machine_usage
  ADD CONSTRAINT machine_usage_timesheet_id_fkey
  FOREIGN KEY (timesheet_id) REFERENCES public.timesheets(id) ON DELETE CASCADE;

ALTER TABLE public.machine_usage
  ADD CONSTRAINT machine_usage_machine_id_fkey
  FOREIGN KEY (machine_id) REFERENCES public.machines(id) ON DELETE CASCADE;

-- Stap 6: RLS policies toevoegen
ALTER TABLE public.timesheets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.timesheet_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.machine_usage ENABLE ROW LEVEL SECURITY;

-- Timesheets policies
CREATE POLICY "Foreman can manage their own timesheets"
ON public.timesheets FOR ALL
TO authenticated
USING (foreman_id = auth.uid())
WITH CHECK (foreman_id = auth.uid());

CREATE POLICY "Admin and Office can view all timesheets"
ON public.timesheets FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'ADMIN') OR public.has_role(auth.uid(), 'OFFICE'));

CREATE POLICY "Admin and Office can update timesheet status"
ON public.timesheets FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'ADMIN') OR public.has_role(auth.uid(), 'OFFICE'))
WITH CHECK (public.has_role(auth.uid(), 'ADMIN') OR public.has_role(auth.uid(), 'OFFICE'));

-- Timesheet entries policies
CREATE POLICY "Foreman can manage entries for their timesheets"
ON public.timesheet_entries FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.timesheets
    WHERE timesheets.id = timesheet_entries.timesheet_id
    AND timesheets.foreman_id = auth.uid()
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.timesheets
    WHERE timesheets.id = timesheet_entries.timesheet_id
    AND timesheets.foreman_id = auth.uid()
  )
);

CREATE POLICY "Admin and Office can view all entries"
ON public.timesheet_entries FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'ADMIN') OR public.has_role(auth.uid(), 'OFFICE'));

-- Machine usage policies
CREATE POLICY "Foreman can manage machine usage for their timesheets"
ON public.machine_usage FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.timesheets
    WHERE timesheets.id = machine_usage.timesheet_id
    AND timesheets.foreman_id = auth.uid()
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.timesheets
    WHERE timesheets.id = machine_usage.timesheet_id
    AND timesheets.foreman_id = auth.uid()
  )
);

CREATE POLICY "Admin and Office can view all machine usage"
ON public.machine_usage FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'ADMIN') OR public.has_role(auth.uid(), 'OFFICE'));

-- Stap 7: Triggers toevoegen
CREATE TRIGGER update_timesheets_updated_at BEFORE UPDATE ON public.timesheets
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_timesheet_entries_updated_at BEFORE UPDATE ON public.timesheet_entries
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_machine_usage_updated_at BEFORE UPDATE ON public.machine_usage
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Klaar! Timesheet tabellen zijn ge-rebuilt zonder UNIQUE constraint
```

**Voordeel:** Behoudt clients, projecten, locaties, medewerkers, machines!

---

## 🔍 VALIDATIE NA REBUILD

Na de rebuild, test het volgende:

### Test 1: Nieuwe dagstaat maken
1. Ga naar localhost:8085/foreman
2. Maak een nieuwe dagstaat
3. Voeg medewerker(s) toe
4. Klik "Indienen"
5. ✅ Moet succesvol zijn

### Test 2: SUBMITTED dagstaat bewerken
1. Ga naar "Overzicht" tab
2. Klik op een SUBMITTED dagstaat
3. Wijzig iets (voeg medewerker toe)
4. Klik "Indienen"
5. ✅ Moet succesvol zijn (ZONDER error!)

### Test 3: Meerdere dagstaten per dag/locatie
1. Maak dagstaat voor datum X, locatie Y
2. Dien in
3. Maak NOGMAALS dagstaat voor datum X, locatie Y
4. Dien in
5. ✅ Moet beide succesvol zijn (geen duplicate key error!)

---

## ❓ WELKE OPTIE KIEZEN?

| Scenario | Aanbevolen Optie |
|----------|-----------------|
| 🆕 Nieuwe/lege database | Optie 1 of 2 (maakt niet uit) |
| 💾 Database met belangrijke data | **EERST BACKUP!** dan Optie 1 |
| ⚡ Snelle test/development | Optie 2 (CLI) |
| 🛡️ Data behouden | **VEILIG ALTERNATIEF** (alleen timesheets rebuilden) |
| 🤔 Twijfel? | **Optie 1** (Dashboard) is veiligst |

---

## 🆘 HULP NODIG?

**Als iets misgaat:**
1. STOP met wat je bezig bent
2. Check de error message
3. Neem screenshot
4. Vraag om hulp voordat je verder gaat

**Backup maken:**
1. Supabase Dashboard → Database → Backups
2. Klik "Create Backup"
3. Wacht tot backup compleet is
4. NU kun je veilig rebuilden

---

**Laatste update:** 2025-10-09
**Status:** Ready for rebuild
**Risico niveau:** 🔴 HOOG (data verlies mogelijk!)
