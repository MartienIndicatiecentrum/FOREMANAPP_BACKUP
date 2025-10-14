-- ========================================
-- TEST DATA VOOR WEEKLY STATEMENTS
-- Voer deze queries uit om te checken of alles klaar is
-- ========================================

-- 1. Check beschikbare projecten
SELECT
    p.id,
    p.name,
    p.code,
    c.name as client_name,
    p.active
FROM public.projects p
LEFT JOIN public.clients c ON p.client_id = c.id
WHERE p.active = true
ORDER BY c.name, p.name;

-- 2. Check of er locations zijn voor projecten
SELECT
    p.name as project_name,
    COUNT(l.id) as aantal_locations
FROM public.projects p
LEFT JOIN public.locations l ON l.project_id = p.id
WHERE p.active = true
GROUP BY p.id, p.name
ORDER BY p.name;

-- 3. Check of er LOCKED timesheets zijn voor week 41 van 2025
SELECT
    t.date,
    t.status,
    p.name as project_name,
    l.name as location_name,
    s.full_name as foreman_name
FROM voorman.timesheets t
JOIN public.locations l ON t.location_id = l.id
JOIN public.projects p ON l.project_id = p.id
JOIN public.staff s ON t.foreman_id = s.id
WHERE t.status = 'LOCKED'
  AND EXTRACT(YEAR FROM t.date) = 2025
  AND EXTRACT(WEEK FROM t.date) = 41
ORDER BY t.date;

-- 4. Als voorman schema niet werkt, probeer public schema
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
WHERE t.status = 'LOCKED'
  AND EXTRACT(YEAR FROM t.date) = 2025
  AND EXTRACT(WEEK FROM t.date) = 41
ORDER BY t.date;

-- 5. Check ALLE timesheets (ongeacht status) voor week 41
SELECT
    t.date,
    t.status,
    p.name as project_name,
    COUNT(*) as aantal
FROM voorman.timesheets t
JOIN public.locations l ON t.location_id = l.id
JOIN public.projects p ON l.project_id = p.id
WHERE EXTRACT(YEAR FROM t.date) = 2025
  AND EXTRACT(WEEK FROM t.date) = 41
GROUP BY t.date, t.status, p.name
ORDER BY t.date;

-- 6. Check de meest recente timesheets (ongeacht datum en status)
SELECT
    t.date,
    t.status,
    p.name as project_name,
    l.name as location_name,
    s.full_name as foreman_name,
    EXTRACT(WEEK FROM t.date) as week_number,
    EXTRACT(YEAR FROM t.date) as year
FROM voorman.timesheets t
JOIN public.locations l ON t.location_id = l.id
JOIN public.projects p ON l.project_id = p.id
JOIN public.staff s ON t.foreman_id = s.id
ORDER BY t.date DESC, t.created_at DESC
LIMIT 10;

-- ========================================
-- VERWACHT RESULTAAT:
-- ========================================
-- Query 1: Toont alle actieve projecten (moet minstens 1 project tonen)
-- Query 2: Toont aantal locations per project (moet > 0 zijn)
-- Query 3 of 4: Toont LOCKED timesheets voor week 41 van 2025
--               Als geen resultaten: er zijn geen vergrendelde dagstaten!
-- Query 5: Toont ALLE timesheets voor week 41 (alle statussen)
-- Query 6: Toont de 10 meest recente timesheets
-- ========================================

-- ========================================
-- ALS ER GEEN LOCKED TIMESHEETS ZIJN:
-- ========================================
-- Dan moet je eerst:
-- 1. Een dagstaat aanmaken in de Voorman app
-- 2. De dagstaat indienen (status → SUBMITTED)
-- 3. In de Office app de dagstaat vergrendelen (status → LOCKED)
-- 4. Dan pas kun je een afrekenstaat aanmaken
-- ========================================
