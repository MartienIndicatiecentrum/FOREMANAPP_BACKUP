-- ============================================================================
-- MIGRATIE: Voeg ZZP kolommen toe aan staff tabel
-- ============================================================================
--
-- INSTRUCTIES:
-- 1. Ga naar je Supabase Dashboard
-- 2. Klik op 'SQL Editor' in het linkermenu
-- 3. Kopieer deze HELE file en plak in de SQL Editor
-- 4. Klik 'Run' (of druk Ctrl+Enter)
-- 5. Wacht tot het klaar is
-- 6. Ga naar 'Table Editor' en vernieuw de staff tabel om te controleren
--
-- VEILIG: Dit script skipt automatisch als kolommen al bestaan
-- ============================================================================

-- Voeg is_zzp kolom toe (skip als al bestaat)
DO $$ BEGIN
    ALTER TABLE public.staff
    ADD COLUMN is_zzp BOOLEAN DEFAULT false;
EXCEPTION
    WHEN duplicate_column THEN
        RAISE NOTICE 'Kolom is_zzp bestaat al';
END $$;

-- Voeg zzp_company_name kolom toe (skip als al bestaat)
DO $$ BEGIN
    ALTER TABLE public.staff
    ADD COLUMN zzp_company_name TEXT;
EXCEPTION
    WHEN duplicate_column THEN
        RAISE NOTICE 'Kolom zzp_company_name bestaat al';
END $$;

-- Voeg zzp_kvk kolom toe (skip als al bestaat)
DO $$ BEGIN
    ALTER TABLE public.staff
    ADD COLUMN zzp_kvk TEXT;
EXCEPTION
    WHEN duplicate_column THEN
        RAISE NOTICE 'Kolom zzp_kvk bestaat al';
END $$;

-- Voeg zzp_btw kolom toe (skip als al bestaat)
DO $$ BEGIN
    ALTER TABLE public.staff
    ADD COLUMN zzp_btw TEXT;
EXCEPTION
    WHEN duplicate_column THEN
        RAISE NOTICE 'Kolom zzp_btw bestaat al';
END $$;

-- Verifieer de kolommen
SELECT
    column_name,
    data_type,
    column_default,
    CASE WHEN is_nullable = 'YES' THEN 'NULL' ELSE 'NOT NULL' END as nullable
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'staff'
  AND column_name IN ('is_zzp', 'zzp_company_name', 'zzp_kvk', 'zzp_btw')
ORDER BY column_name;

-- Toon bevestiging
SELECT 'Migratie succesvol voltooid! ZZP kolommen zijn toegevoegd aan staff tabel.' as status;
