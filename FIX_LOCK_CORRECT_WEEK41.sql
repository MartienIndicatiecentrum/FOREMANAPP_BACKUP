-- ========================================
-- FIX: Vergrendel de CORRECTE week 41 timesheets
-- Week 41 volgens FRONTEND: 2025-10-13 t/m 2025-10-19
-- ========================================

-- STAP 1: Unlock de verkeerde datums (week 40 volgens frontend)
UPDATE public.timesheets
SET
    status = 'SUBMITTED',
    updated_at = NOW()
WHERE status = 'LOCKED'
  AND date < '2025-10-13'::date;

-- STAP 2: Check welke timesheets er zijn voor CORRECTE week 41 (13-19 okt)
SELECT
    t.date,
    t.status,
    p.name as project_name,
    COUNT(*) as aantal
FROM public.timesheets t
JOIN public.locations l ON t.location_id = l.id
JOIN public.projects p ON l.project_id = p.id
WHERE t.date >= '2025-10-13'::date
  AND t.date <= '2025-10-19'::date
GROUP BY t.date, t.status, p.name
ORDER BY t.date;

-- STAP 3: Vergrendel ALLEEN timesheets voor week 41 (13-19 oktober)
UPDATE public.timesheets
SET
    status = 'LOCKED',
    updated_at = NOW()
WHERE status = 'SUBMITTED'
  AND date >= '2025-10-13'::date
  AND date <= '2025-10-19'::date;

-- STAP 4: Verificatie - check de LOCKED timesheets
SELECT
    t.date,
    t.status,
    p.name as project_name,
    l.name as location_name
FROM public.timesheets t
JOIN public.locations l ON t.location_id = l.id
JOIN public.projects p ON l.project_id = p.id
WHERE t.status = 'LOCKED'
  AND t.date >= '2025-10-13'::date
  AND t.date <= '2025-10-19'::date
ORDER BY t.date;

-- ========================================
-- VERWACHT RESULTAAT:
-- ========================================
-- Stap 1: UPDATE X (unlock verkeerde datums)
-- Stap 2: Toont timesheets tussen 13 en 19 oktober
-- Stap 3: UPDATE Y (lock correcte datums)
-- Stap 4: Toont alleen LOCKED timesheets voor 13-19 oktober
-- ========================================

-- ========================================
-- NA DEZE FIX:
-- ========================================
-- Ga terug naar Office app → Refresh (F5)
-- Selecteer Week 41, Jaar 2025
-- Klik "Afrekenstaat Aanmaken"
-- Dit zou nu moeten werken!
-- ========================================
