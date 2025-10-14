-- ========================================
-- UPDATE: Verplaats timesheets naar Week 41
-- Van: 9, 11, 12 oktober → Naar: 14, 16, 17 oktober
-- ========================================

-- STAP 1: Backup - toon huidige datums
SELECT
    date,
    status,
    COUNT(*) as aantal
FROM public.timesheets
WHERE date IN ('2025-10-09', '2025-10-11', '2025-10-12')
GROUP BY date, status
ORDER BY date;

-- STAP 2: Update de datums (+5 dagen = binnen week 41)
-- 2025-10-09 → 2025-10-14 (dinsdag)
UPDATE public.timesheets
SET date = '2025-10-14'::date, updated_at = NOW()
WHERE date = '2025-10-09'::date;

-- 2025-10-11 → 2025-10-16 (donderdag)
UPDATE public.timesheets
SET date = '2025-10-16'::date, updated_at = NOW()
WHERE date = '2025-10-11'::date;

-- 2025-10-12 → 2025-10-17 (vrijdag)
UPDATE public.timesheets
SET date = '2025-10-17'::date, updated_at = NOW()
WHERE date = '2025-10-12'::date;

-- STAP 3: Zet alle statussen naar LOCKED
UPDATE public.timesheets
SET status = 'LOCKED', updated_at = NOW()
WHERE date >= '2025-10-13'::date
  AND date <= '2025-10-19'::date;

-- STAP 4: Verificatie - check week 41 timesheets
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

-- ========================================
-- VERWACHT RESULTAAT:
-- ========================================
-- Stap 2: UPDATE statements returnen aantal aangepaste rijen
-- Stap 3: UPDATE X (alle timesheets tussen 13-19 okt)
-- Stap 4: Toont timesheets voor week 41 met status LOCKED
-- ========================================

-- ========================================
-- NA DEZE UPDATE:
-- ========================================
-- 1. Ga terug naar Office app
-- 2. Refresh pagina (F5)
-- 3. Selecteer Week 41, 2025
-- 4. Klik "Afrekenstaat Aanmaken"
-- 5. Zou nu moeten werken! ✅
-- ========================================
