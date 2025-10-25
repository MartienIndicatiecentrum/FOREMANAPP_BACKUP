# Overtime Hours Migration Toepassen op Cloud Supabase

## ⚠️ KRITIEK: Eerst Backup Maken

Voordat je deze migration toepast op de cloud database:

```bash
# 1. Maak een backup via Supabase Dashboard
# Ga naar: https://supabase.com/dashboard/project/hongpvcebredljrxtjsi/settings/backups
# OF download een export van je huidige database
```

## Stap 1: Check of overtime_hours tabel al bestaat

Voer dit uit in de Supabase SQL Editor:

```sql
SELECT EXISTS (
  SELECT FROM information_schema.tables
  WHERE table_schema = 'public'
  AND table_name = 'overtime_hours'
);
```

### Als de tabel AL bestaat:
- Skip deze migration
- Ga direct naar "Types Regenereren"

### Als de tabel NIET bestaat:
- Ga verder met Stap 2

## Stap 2: Migration Toepassen

### Optie A: Via Supabase Dashboard (Aanbevolen voor eerste keer)

1. Ga naar: https://supabase.com/dashboard/project/hongpvcebredljrxtjsi/sql/new
2. Kopieer de volledige inhoud van: `supabase/migrations/20250125000001_create_overtime_hours_table.sql`
3. Plak in SQL Editor
4. Klik "Run"
5. Verifieer: "Success. No rows returned"

### Optie B: Via Supabase CLI

```bash
# Link je project (eenmalig)
supabase link --project-ref hongpvcebredljrxtjsi

# Push migration
supabase db push

# Of alleen deze specifieke migration
supabase migration up 20250125000001
```

## Stap 3: Verifieer de Tabel

Voer dit uit in SQL Editor om te verifiëren:

```sql
-- Check tabel structuur
SELECT
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'overtime_hours'
ORDER BY ordinal_position;

-- Check indexes
SELECT indexname, indexdef
FROM pg_indexes
WHERE schemaname = 'public'
  AND tablename = 'overtime_hours';
```

Verwachte output:
- ✅ confirmed kolom: boolean, nullable NO, default false
- ✅ 3 indexes: timesheet_id, timesheet_entry_id, confirmed

## Stap 4: Test de Tabel

Voer een simpele test uit:

```sql
-- Test insert (daarna weer verwijderen)
INSERT INTO public.overtime_hours (
  timesheet_id,
  timesheet_entry_id,
  overtime_type,
  day,
  qty_hours,
  confirmed
) VALUES (
  gen_random_uuid(), -- fake timesheet_id (zal falen op foreign key)
  NULL,
  'weekdag',
  'Ma',
  2.50,
  false
);

-- Als je foreign key error krijgt, is dat GOED (betekent constraints werken)
-- Error verwacht: "violates foreign key constraint"
```

## Na Succesvolle Migration

✅ Ga verder met: Types Regenereren (`npx supabase gen types typescript`)

## Troubleshooting

### Error: "relation already exists"
→ Tabel bestaat al, skip deze migration

### Error: "permission denied"
→ Check of je ingelogd bent met de juiste credentials

### Error: "could not connect"
→ Check .env file: VITE_SUPABASE_URL en VITE_SUPABASE_ANON_KEY

## Rollback (Als nodig)

Als er iets mis gaat:

```sql
-- Verwijder tabel (voorzichtig!)
DROP TABLE IF EXISTS public.overtime_hours CASCADE;

-- Of alleen indexes verwijderen
DROP INDEX IF EXISTS idx_overtime_hours_timesheet_id;
DROP INDEX IF EXISTS idx_overtime_hours_timesheet_entry_id;
DROP INDEX IF EXISTS idx_overtime_hours_confirmed;
```
