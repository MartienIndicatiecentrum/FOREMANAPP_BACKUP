-- ========================================
-- VERIFICATIE: Week Berekening Fix
-- Test of frontend en SQL nu consistent zijn
-- ========================================

-- NIEUWE FRONTEND BEREKENING (na fix):
-- Week 41, 2025:
-- jan4 = 2025-01-04 (zaterdag)
-- week1Monday = startOfWeek(2025-01-04, weekStartsOn=1) = 2025-01-06 (maandag)
-- targetMonday = 2025-01-06 + ((41-1) * 7) = 2025-01-06 + 280 = 2025-10-06
-- targetSunday = 2025-10-06 + 6 = 2025-10-12
--
-- VERWACHT: Week 41 = 6 oktober t/m 12 oktober 2025

-- 1. Verificatie: Wat is week 41 volgens SQL?
SELECT
    '2025-10-06'::date as datum,
    EXTRACT(WEEK FROM '2025-10-06'::date) as sql_week_number,
    '2025-10-12'::date as eind_datum,
    EXTRACT(WEEK FROM '2025-10-12'::date) as eind_week_number;

-- 2. Check welke data je hebt per SQL week nummer
SELECT
    EXTRACT(WEEK FROM date) as sql_week,
    MIN(date) as week_start,
    MAX(date) as week_end,
    COUNT(*) as aantal_dagstaten,
    COUNT(CASE WHEN status = 'LOCKED' THEN 1 END) as aantal_locked
FROM public.timesheets
WHERE EXTRACT(YEAR FROM date) = 2025
  AND EXTRACT(WEEK FROM date) IN (40, 41, 42)
GROUP BY EXTRACT(WEEK FROM date)
ORDER BY sql_week;

-- 3. Huidige LOCKED timesheets met SQL week nummer
SELECT
    date,
    EXTRACT(WEEK FROM date) as sql_week,
    status,
    COUNT(*) as aantal
FROM public.timesheets
WHERE status = 'LOCKED'
  AND EXTRACT(YEAR FROM date) = 2025
GROUP BY date, status
ORDER BY date;

-- 4. ISO Week Numbers (zoals date-fns gebruikt)
-- ISO 8601: Week begint op maandag, week 1 bevat de eerste donderdag van het jaar
SELECT
    date,
    TO_CHAR(date, 'IYYY-IW') as iso_year_week,
    EXTRACT(ISOYEAR FROM date) as iso_year,
    EXTRACT(WEEK FROM date) as iso_week,
    status
FROM public.timesheets
WHERE EXTRACT(YEAR FROM date) = 2025
  AND date >= '2025-10-01'
ORDER BY date;

-- ========================================
-- VERWACHT RESULTAAT NA FIX:
-- ========================================
-- Query 1:
--   datum: 2025-10-06, sql_week_number: 41
--   eind_datum: 2025-10-12, eind_week_number: 41
--
-- Query 2:
--   Week 40: 2025-09-29 t/m 2025-10-05
--   Week 41: 2025-10-06 t/m 2025-10-12
--   Week 42: 2025-10-13 t/m 2025-10-19
--
-- Query 3:
--   2025-10-14: week 42, LOCKED (je huidige data)
--
-- Query 4:
--   ISO week numbers die matchen met SQL
-- ========================================

-- ========================================
-- ACTIE VEREIST:
-- ========================================
-- Als je LOCKED timesheets op 2025-10-14 hebt:
--   → Dit is SQL week 42, NIET week 41!
--   → Je moet ze verplaatsen naar week 41 (6-12 oktober)
--
-- Verplaats 2025-10-14 → 2025-10-09 (week 41)
UPDATE public.timesheets
SET date = '2025-10-09'::date, updated_at = NOW()
WHERE date = '2025-10-14'::date;

-- OF maak nieuwe test data voor echte week 41:
-- Week 41 = 6, 7, 8, 9, 10, 11, 12 oktober 2025
-- ========================================
