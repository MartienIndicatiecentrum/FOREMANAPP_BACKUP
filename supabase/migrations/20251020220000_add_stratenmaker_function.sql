-- Add STRATENMAKER function
-- This adds the missing STRATENMAKER function that is used in the TimesheetForm dropdown

BEGIN;

-- Insert STRATENMAKER function
INSERT INTO public.functions (code, label, description) VALUES
    ('STRATENMAKER', 'Stratenmaker', 'Aanleg en onderhoud van straten en wegen')
ON CONFLICT (code) DO NOTHING;

COMMIT;

-- Verify
SELECT code, label, description
FROM public.functions
WHERE code = 'STRATENMAKER';
