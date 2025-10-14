-- ========================================
-- FIX: VERGRENDEL DAGSTATEN IN CORRECT SCHEMA
-- ========================================

-- STAP 1: Check in welk schema de timesheets zitten
SELECT 'public' as schema_name, COUNT(*) as aantal
FROM public.timesheets
WHERE status = 'SUBMITTED'
  AND EXTRACT(YEAR FROM date) = 2025
  AND EXTRACT(WEEK FROM date) = 41
UNION ALL
SELECT 'voorman' as schema_name, COUNT(*) as aantal
FROM voorman.timesheets
WHERE status = 'SUBMITTED'
  AND EXTRACT(YEAR FROM date) = 2025
  AND EXTRACT(WEEK FROM date) = 41;

-- Als het resultaat laat zien dat ze in PUBLIC schema zitten:

-- STAP 2A: Vergrendel timesheets in PUBLIC schema
UPDATE public.timesheets
SET
    status = 'LOCKED',
    updated_at = NOW()
WHERE status = 'SUBMITTED'
  AND EXTRACT(YEAR FROM date) = 2025
  AND EXTRACT(WEEK FROM date) = 41;

-- STAP 2B: Als ze toch in VOORMAN schema zitten, gebruik deze:
UPDATE voorman.timesheets
SET
    status = 'LOCKED',
    updated_at = NOW()
WHERE status = 'SUBMITTED'
  AND EXTRACT(YEAR FROM date) = 2025
  AND EXTRACT(WEEK FROM date) = 41;

-- STAP 3: Verificatie - check in BEIDE schemas
SELECT 'public' as schema_name, t.date, t.status, p.name as project_name
FROM public.timesheets t
JOIN public.locations l ON t.location_id = l.id
JOIN public.projects p ON l.project_id = p.id
WHERE t.status = 'LOCKED'
  AND EXTRACT(YEAR FROM t.date) = 2025
  AND EXTRACT(WEEK FROM t.date) = 41
UNION ALL
SELECT 'voorman' as schema_name, t.date, t.status, p.name as project_name
FROM voorman.timesheets t
JOIN public.locations l ON t.location_id = l.id
JOIN public.projects p ON l.project_id = p.id
WHERE t.status = 'LOCKED'
  AND EXTRACT(YEAR FROM t.date) = 2025
  AND EXTRACT(WEEK FROM t.date) = 41
ORDER BY date;

-- ========================================
-- VERWACHT RESULTAAT:
-- ========================================
-- Stap 1: Toont in welk schema de 5 dagstaten zitten
-- Stap 2A of 2B: UPDATE 5 (afhankelijk van schema)
-- Stap 3: Toont 5 LOCKED dagstaten
-- ========================================
