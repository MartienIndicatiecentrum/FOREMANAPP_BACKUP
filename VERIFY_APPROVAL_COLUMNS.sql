-- ========================================
-- VERIFICATIE: Approval Kolommen Bestaan
-- ========================================

-- Check of approved_at en approved_by kolommen bestaan
SELECT
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_name = 'weekly_statements'
  AND (table_schema = 'kantoor' OR table_schema = 'public')
  AND column_name IN ('approved_at', 'approved_by')
ORDER BY column_name;

-- Als de kolommen NIET bestaan, voer dan deze ALTER TABLE uit:
-- ALTER TABLE kantoor.weekly_statements
-- ADD COLUMN IF NOT EXISTS approved_at TIMESTAMP WITH TIME ZONE,
-- ADD COLUMN IF NOT EXISTS approved_by UUID REFERENCES public.profiles(id);

-- Verificatie: Check huidige afrekenstaten met status
SELECT
    id,
    week_number,
    year,
    status,
    approved_at,
    approved_by,
    created_at
FROM kantoor.weekly_statements
ORDER BY created_at DESC
LIMIT 10;

-- ========================================
-- VERWACHT RESULTAAT:
-- ========================================
-- Query 1: Toont approved_at en approved_by kolommen
-- Query 2: Toont afrekenstaten met hun status
-- ========================================
