-- ========================================
-- CHECK: Welke datums zijn er in oktober 2025?
-- ========================================

-- 1. Alle timesheets in oktober 2025
SELECT
    date,
    status,
    COUNT(*) as aantal,
    EXTRACT(WEEK FROM date) as sql_week,
    CASE
        WHEN date >= '2025-10-13' AND date <= '2025-10-19' THEN 'Week 41 (frontend)'
        WHEN date >= '2025-10-06' AND date <= '2025-10-12' THEN 'Week 40 (frontend)'
        ELSE 'Andere week'
    END as frontend_week
FROM public.timesheets
WHERE date >= '2025-10-01' AND date <= '2025-10-31'
GROUP BY date, status
ORDER BY date;

-- 2. Details van alle timesheets
SELECT
    t.date,
    t.status,
    p.name as project_name,
    l.name as location_name,
    s.full_name as foreman_name
FROM public.timesheets t
JOIN public.locations l ON t.location_id = l.id
JOIN public.projects p ON l.project_id = p.id
JOIN public.staff s ON t.foreman_id = s.id
WHERE t.date >= '2025-10-01' AND t.date <= '2025-10-31'
ORDER BY t.date, t.status;

-- ========================================
-- RESULTAAT INTERPRETATIE:
-- ========================================
-- Als je GEEN datums ziet tussen 13-19 oktober:
--   → Je moet nieuwe test dagstaten aanmaken voor die week
--   OF
--   → De bestaande dagstaten updaten naar de juiste datums
-- ========================================
