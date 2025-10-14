-- ========================================
-- CHECK TIMESHEETS STATUS COLUMN
-- Voer dit uit in de Supabase SQL Editor
-- ========================================

-- 1. Check welke kolommen de timesheets tabel heeft
SELECT
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_schema = 'voorman'
  AND table_name = 'timesheets'
ORDER BY ordinal_position;

-- 2. Als voorman schema niet bestaat, check public schema
SELECT
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'timesheets'
ORDER BY ordinal_position;

-- 3. Check huidige status waarden in de data
SELECT
    status,
    COUNT(*) as aantal
FROM voorman.timesheets
GROUP BY status
ORDER BY status;

-- 4. Als voorman.timesheets niet bestaat, check public.timesheets
SELECT
    status,
    COUNT(*) as aantal
FROM public.timesheets
GROUP BY status
ORDER BY status;

-- 5. Check welke schemas er zijn
SELECT schema_name
FROM information_schema.schemata
WHERE schema_name IN ('public', 'voorman')
ORDER BY schema_name;

-- ========================================
-- VERWACHT RESULTAAT:
-- ========================================
-- Query 1 of 2 zou een rij moeten tonen met:
-- column_name = 'status'
-- data_type = 'text'
-- is_nullable = 'YES'
-- column_default = 'DRAFT'::text
--
-- Query 3 of 4 zou moeten tonen:
-- status | aantal
-- -------+-------
-- DRAFT  | X
-- SUBMITTED | Y
-- LOCKED | Z
-- ========================================
