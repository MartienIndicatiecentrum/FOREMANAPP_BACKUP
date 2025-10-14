-- ========================================
-- VERGRENDEL DAGSTATEN IN PUBLIC SCHEMA
-- Er zijn 22 dagstaten voor week 41 van 2025
-- ========================================

-- STAP 1: Check huidige status van deze 22 dagstaten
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
WHERE EXTRACT(YEAR FROM t.date) = 2025
  AND EXTRACT(WEEK FROM t.date) = 41
ORDER BY t.status, t.date;

-- STAP 2: Vergrendel ALLEEN de SUBMITTED dagstaten
UPDATE public.timesheets
SET
    status = 'LOCKED',
    updated_at = NOW()
WHERE status = 'SUBMITTED'
  AND EXTRACT(YEAR FROM date) = 2025
  AND EXTRACT(WEEK FROM date) = 41;

-- Dit zou moeten returnen: UPDATE 5 (of hoeveel SUBMITTED er zijn)

-- STAP 3: Verificatie - check de nieuwe status
SELECT
    status,
    COUNT(*) as aantal
FROM public.timesheets
WHERE EXTRACT(YEAR FROM date) = 2025
  AND EXTRACT(WEEK FROM date) = 41
GROUP BY status
ORDER BY status;

-- STAP 4: Details van alle LOCKED dagstaten voor week 41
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

-- ========================================
-- VERWACHT RESULTAAT:
-- ========================================
-- Stap 1: Toont 22 dagstaten met verschillende statussen
-- Stap 2: UPDATE X (waar X = aantal SUBMITTED dagstaten)
-- Stap 3: Toont status breakdown, bijv:
--         DRAFT: Y
--         LOCKED: X
-- Stap 4: Toont alle LOCKED dagstaten met details
-- ========================================

-- ========================================
-- NA DEZE UPDATE:
-- ========================================
-- 1. Ga terug naar de Office app
-- 2. Refresh de pagina (F5)
-- 3. Ga naar "Afrekenstaten" tab
-- 4. Klik "Afrekenstaat Aanmaken"
-- 5. Selecteer:
--    - Project: Demo Klant BV - Stadsbrug Renovatie
--    - Jaar: 2025
--    - Week: 41
-- 6. Klik "Afrekenstaat Aanmaken"
--
-- De rode melding zou nu WEG moeten zijn!
-- ========================================
