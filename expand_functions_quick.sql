-- Quick fix: Add new function codes to enum
-- Copy and paste this entire script into Supabase SQL Editor

-- Step 1: Add new enum values
ALTER TYPE function_code ADD VALUE IF NOT EXISTS 'TIMMERMAN';
ALTER TYPE function_code ADD VALUE IF NOT EXISTS 'METSELAAR';
ALTER TYPE function_code ADD VALUE IF NOT EXISTS 'LOODGIETER';
ALTER TYPE function_code ADD VALUE IF NOT EXISTS 'ELECTRICIEN';
ALTER TYPE function_code ADD VALUE IF NOT EXISTS 'SCHILDER';
ALTER TYPE function_code ADD VALUE IF NOT EXISTS 'STUKADOOR';
ALTER TYPE function_code ADD VALUE IF NOT EXISTS 'TEGELZETTER';
ALTER TYPE function_code ADD VALUE IF NOT EXISTS 'MONTEUR';
ALTER TYPE function_code ADD VALUE IF NOT EXISTS 'HULPKRACHT';
ALTER TYPE function_code ADD VALUE IF NOT EXISTS 'KRAANMACHINIST';
ALTER TYPE function_code ADD VALUE IF NOT EXISTS 'HEFTRUCK_CHAUFFEUR';
ALTER TYPE function_code ADD VALUE IF NOT EXISTS 'CHAUFFEUR';

-- Step 2: Insert the functions (will be available immediately)
INSERT INTO public.functions (code, label, description) VALUES
    ('TIMMERMAN', 'Timmerman', 'Algemene timmerwerk en kozijnen'),
    ('METSELAAR', 'Metselaar', 'Metselwerk en voegwerk'),
    ('LOODGIETER', 'Loodgieter', 'Sanitair en leidingwerk'),
    ('ELECTRICIEN', 'Electriciën', 'Elektrische installaties'),
    ('SCHILDER', 'Schilder', 'Schilderwerk binnen en buiten'),
    ('STUKADOOR', 'Stukadoor', 'Pleisterwerk en afwerking'),
    ('TEGELZETTER', 'Tegelzetter', 'Tegelwerk vloeren en wanden'),
    ('MONTEUR', 'Monteur', 'Algemene montage en assemblage'),
    ('HULPKRACHT', 'Hulpkracht', 'Algemene ondersteuning en hulpwerk'),
    ('KRAANMACHINIST', 'Kraanmachinist', 'Bedienen van kraanmachines'),
    ('HEFTRUCK_CHAUFFEUR', 'Heftruck Chauffeur', 'Bedienen van heftrucks'),
    ('CHAUFFEUR', 'Chauffeur', 'Transport en logistiek')
ON CONFLICT (code) DO NOTHING;

-- Verify
SELECT code, label, description FROM public.functions ORDER BY label;
