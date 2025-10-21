-- ========================================
-- VERGRENDEL DAGSTATEN VOOR WEEK 41 VAN 2025
-- Dit verandert alle SUBMITTED dagstaten naar LOCKED
-- ========================================

-- STAP 1: Check welke dagstaten vergrendeld zullen worden
SELECT
    t.id,
    t.date,
    t.status,
    p.name as project_name,
    l.name as location_name,
    s.full_name as foreman_name
FROM voorman.timesheets t
JOIN public.locations l ON t.location_id = l.id
JOIN public.projects p ON l.project_id = p.id
JOIN public.staff s ON t.foreman_id = s.id
WHERE t.status = 'SUBMITTED'
  AND EXTRACT(YEAR FROM t.date) = 2025
  AND EXTRACT(WEEK FROM t.date) = 41
ORDER BY t.date;

-- STAP 2: Vergrendel deze dagstaten
-- Dit verandert de status van SUBMITTED naar LOCKED
UPDATE voorman.timesheets
SET
    status = 'LOCKED',
    updated_at = NOW()
WHERE status = 'SUBMITTED'
  AND EXTRACT(YEAR FROM date) = 2025
  AND EXTRACT(WEEK FROM date) = 41;

-- STAP 3: Verificatie - check of ze nu LOCKED zijn
SELECT
    t.id,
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

-- ========================================
-- VERWACHT RESULTAAT:
-- ========================================
-- Stap 1: Toont 5 dagstaten met status SUBMITTED
-- Stap 2: UPDATE voorman.timesheets statement returns: UPDATE 5
-- Stap 3: Toont 5 dagstaten met status LOCKED
-- ========================================

-- ========================================
-- NA HET VERGRENDELEN:
-- ========================================
-- Ga nu terug naar de Office app
-- Klik op "Afrekenstaten" → "Nieuwe Afrekenstaat Aanmaken"
-- Selecteer:
--   - Project: Demo Klant BV - Stadsbrug Renovatie
--   - Jaar: 2025
--   - Week: 41
-- Klik "Afrekenstaat Aanmaken"
--
-- Dit zou nu moeten werken!
-- ========================================

-- ========================================
-- TERUGDRAAIEN (indien nodig):
-- ========================================
-- Als je wilt terugdraaien naar SUBMITTED:
/*
UPDATE voorman.timesheets
SET
    status = 'SUBMITTED',
    updated_at = NOW()
WHERE status = 'LOCKED'
  AND EXTRACT(YEAR FROM date) = 2025
  AND EXTRACT(WEEK FROM date) = 41;
*/
