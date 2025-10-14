-- ========================================
-- DEBUG: Week 41 Datum Verschillen
-- ========================================

-- 1. Wat berekent de FRONTEND voor week 41?
-- (Gebaseerd op calculateWeekDates functie)
-- Week 41 van 2025 volgens custom logica:
-- firstDayOfYear = 2025-01-01 (woensdag)
-- daysToMonday = (8 - 3) % 7 = 5
-- firstMonday = 2025-01-06
-- weekStart = 2025-01-06 + ((41-1) * 7) = 2025-01-06 + 280 = 2025-10-13
-- weekEnd = 2025-10-13 + 6 = 2025-10-19

SELECT
    '2025-10-13'::date as frontend_week_start,
    '2025-10-19'::date as frontend_week_end;

-- 2. Welke datums hebben onze LOCKED timesheets?
SELECT
    date,
    EXTRACT(WEEK FROM date) as sql_week_number,
    EXTRACT(YEAR FROM date) as year,
    COUNT(*) as aantal
FROM public.timesheets
WHERE status = 'LOCKED'
  AND EXTRACT(YEAR FROM date) = 2025
GROUP BY date
ORDER BY date;

-- 3. Check: Vallen onze LOCKED timesheets binnen de frontend datums?
SELECT
    t.date,
    t.status,
    p.name as project_name,
    CASE
        WHEN t.date >= '2025-10-13'::date AND t.date <= '2025-10-19'::date
        THEN 'JA - Binnen frontend range'
        ELSE 'NEE - Buiten frontend range'
    END as binnen_week41_frontend
FROM public.timesheets t
JOIN public.locations l ON t.location_id = l.id
JOIN public.projects p ON l.project_id = p.id
WHERE t.status = 'LOCKED'
  AND EXTRACT(YEAR FROM t.date) = 2025
ORDER BY t.date;

-- 4. Check project_id filter
-- Haal project_id op voor "Stadsbrug Renovatie"
SELECT
    p.id as project_id,
    p.name as project_name,
    c.name as client_name
FROM public.projects p
JOIN public.clients c ON p.client_id = c.id
WHERE p.name ILIKE '%Stadsbrug%';

-- 5. Exacte query die de FRONTEND uitvoert
-- Vervang PROJECT_ID met de echte ID uit stap 4
-- Bijvoorbeeld: '760bc1b5-6c21-4e11-ac9b-36e08e...'
SELECT
    t.id,
    t.date,
    t.status,
    l.name as location_name,
    p.name as project_name
FROM public.timesheets t
JOIN public.locations l ON t.location_id = l.id
JOIN public.projects p ON l.project_id = p.id
WHERE p.id = 'VERVANG_MET_PROJECT_ID_UIT_STAP_4'
  AND t.date >= '2025-10-13'::date
  AND t.date <= '2025-10-19'::date
  AND t.status = 'LOCKED';

-- ========================================
-- VERWACHT PROBLEEM:
-- ========================================
-- Als stap 3 toont "NEE - Buiten frontend range":
--   → De LOCKED timesheets hebben andere datums dan week 41 (2025-10-13 t/m 2025-10-19)
--   → SQL EXTRACT(WEEK FROM date) = 41 komt NIET overeen met frontend berekening
--
-- Als stap 5 geen resultaten geeft:
--   → Project ID filter werkt niet
--   → Of RLS policy blokkeert de query
-- ========================================
