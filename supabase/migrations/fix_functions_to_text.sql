-- Change function_code from enum to TEXT to allow free text input
-- This allows users to enter custom functions or choose from predefined ones

BEGIN;

-- Step 1: Add a temporary TEXT column
ALTER TABLE public.functions ADD COLUMN code_temp TEXT;

-- Step 2: Copy data from enum column to text column
UPDATE public.functions SET code_temp = code::TEXT;

-- Step 3: Drop the old enum column (this will also drop the constraint)
ALTER TABLE public.functions DROP COLUMN code;

-- Step 4: Rename temp column to code
ALTER TABLE public.functions RENAME COLUMN code_temp TO code;

-- Step 5: Add back the unique constraint (but now on TEXT type)
ALTER TABLE public.functions ADD CONSTRAINT functions_code_unique UNIQUE (code);

-- Step 6: Add NOT NULL constraint
ALTER TABLE public.functions ALTER COLUMN code SET NOT NULL;

-- Step 7: Insert the standard functions (they'll serve as dropdown options)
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

COMMIT;

-- Verify the changes
SELECT code, label, description
FROM public.functions
ORDER BY label;

-- Show the new column type
SELECT
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns
WHERE table_name = 'functions'
AND table_schema = 'public'
ORDER BY ordinal_position;
