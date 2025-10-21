-- ========================================
-- ADD STATUS COLUMN TO TIMESHEETS
-- Alleen uitvoeren als de status kolom NIET bestaat
-- ========================================

-- Voor voorman schema
ALTER TABLE voorman.timesheets
ADD COLUMN IF NOT EXISTS status TEXT
CHECK (status IN ('DRAFT', 'SUBMITTED', 'LOCKED'))
DEFAULT 'DRAFT';

-- Als je public schema gebruikt in plaats van voorman
ALTER TABLE public.timesheets
ADD COLUMN IF NOT EXISTS status TEXT
CHECK (status IN ('DRAFT', 'SUBMITTED', 'LOCKED'))
DEFAULT 'DRAFT';

-- Voeg index toe voor betere query performance
CREATE INDEX IF NOT EXISTS idx_voorman_timesheets_status
ON voorman.timesheets(status);

CREATE INDEX IF NOT EXISTS idx_public_timesheets_status
ON public.timesheets(status);

-- Comment toevoegen
COMMENT ON COLUMN voorman.timesheets.status IS 'DRAFT: being edited, SUBMITTED: ready for office, LOCKED: finalized';

-- Verificatie
SELECT
    column_name,
    data_type,
    column_default,
    is_nullable
FROM information_schema.columns
WHERE table_name = 'timesheets'
  AND column_name = 'status'
ORDER BY table_schema;
