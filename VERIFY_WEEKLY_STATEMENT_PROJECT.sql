-- ========================================
-- VERIFICATIE: Weekly Statement Project Koppeling
-- Voer dit uit in de Supabase SQL Editor na het aanmaken van een afrekenstaat
-- ========================================

-- 1. Check of weekly_statements tabel bestaat en welk schema
SELECT
    table_schema,
    table_name
FROM information_schema.tables
WHERE table_name = 'weekly_statements'
ORDER BY table_schema;

-- 2. Check de kolommen van weekly_statements (inclusief project_id)
SELECT
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_name = 'weekly_statements'
  AND (table_schema = 'kantoor' OR table_schema = 'public')
ORDER BY ordinal_position;

-- 3. Check de foreign key constraints
SELECT
    tc.table_schema,
    tc.constraint_name,
    tc.table_name,
    kcu.column_name,
    ccu.table_schema AS foreign_table_schema,
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
    ON tc.constraint_name = kcu.constraint_name
    AND tc.table_schema = kcu.table_schema
JOIN information_schema.constraint_column_usage AS ccu
    ON ccu.constraint_name = tc.constraint_name
    AND ccu.table_schema = tc.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY'
  AND tc.table_name = 'weekly_statements'
  AND kcu.column_name = 'project_id';

-- 4. Check alle aangemaakte weekly statements met project details
-- Probeer eerst kantoor schema
SELECT
    ws.id,
    ws.week_number,
    ws.year,
    ws.project_id,
    p.name as project_name,
    p.code as project_code,
    c.name as client_name,
    ws.status,
    ws.total_costs,
    ws.created_at
FROM kantoor.weekly_statements ws
LEFT JOIN public.projects p ON ws.project_id = p.id
LEFT JOIN public.clients c ON p.client_id = c.id
ORDER BY ws.created_at DESC
LIMIT 10;

-- 5. Als kantoor schema niet bestaat, probeer public schema
SELECT
    ws.id,
    ws.week_number,
    ws.year,
    ws.project_id,
    p.name as project_name,
    p.code as project_code,
    c.name as client_name,
    ws.status,
    ws.total_costs,
    ws.created_at
FROM public.weekly_statements ws
LEFT JOIN public.projects p ON ws.project_id = p.id
LEFT JOIN public.clients c ON p.client_id = c.id
ORDER BY ws.created_at DESC
LIMIT 10;

-- 6. Check of er orphaned records zijn (weekly_statements zonder geldig project)
SELECT
    ws.id,
    ws.project_id,
    ws.week_number,
    ws.year
FROM kantoor.weekly_statements ws
WHERE NOT EXISTS (
    SELECT 1 FROM public.projects p WHERE p.id = ws.project_id
);

-- 7. Tel het aantal weekly statements per project
SELECT
    p.name as project_name,
    c.name as client_name,
    COUNT(ws.id) as aantal_afrekenstaten
FROM public.projects p
LEFT JOIN public.clients c ON p.client_id = c.id
LEFT JOIN kantoor.weekly_statements ws ON ws.project_id = p.id
GROUP BY p.id, p.name, c.name
HAVING COUNT(ws.id) > 0
ORDER BY COUNT(ws.id) DESC;

-- ========================================
-- VERWACHT RESULTAAT:
-- ========================================
-- Query 1: Zou 'kantoor' schema moeten tonen
-- Query 2: Zou kolom 'project_id' met type 'uuid' moeten tonen
-- Query 3: Zou foreign key constraint naar public.projects(id) moeten tonen
-- Query 4 of 5: Zou alle statements met volledige project info moeten tonen
-- Query 6: Zou GEEN resultaten moeten geven (geen orphaned records)
-- Query 7: Zou aantal statements per project moeten tonen
-- ========================================

-- ========================================
-- TROUBLESHOOTING:
-- ========================================
-- Als query 4 en 5 NULL waarden tonen voor project_name:
--   → De project_id in weekly_statements is incorrect of bestaat niet in projects tabel
--   → Check: SELECT * FROM public.projects WHERE id = 'de-project-id-uit-weekly-statement'

-- Als query 6 resultaten geeft:
--   → Er zijn weekly_statements met ongeldige project_id's
--   → Deze moeten worden verwijderd of gecorrigeerd

-- Als project_id NULL is in weekly_statements:
--   → De INSERT in de frontend code faalt of de kolom wordt niet correct ingevuld
--   → Check browser console voor errors
-- ========================================
