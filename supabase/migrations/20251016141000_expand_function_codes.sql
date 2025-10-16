-- ========================================
-- MIGRATION: Expand function_code enum
-- Created: 2025-10-16
-- Purpose: Add more function codes for common construction roles
-- ========================================

-- First, ensure the functions table has all necessary columns
DO $$
BEGIN
    -- Add updated_at column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
        AND table_name = 'functions'
        AND column_name = 'updated_at'
    ) THEN
        ALTER TABLE public.functions
        ADD COLUMN updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
    END IF;

    -- Add created_at column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
        AND table_name = 'functions'
        AND column_name = 'created_at'
    ) THEN
        ALTER TABLE public.functions
        ADD COLUMN created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
    END IF;
END $$;

-- Add new enum values to function_code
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

-- Insert new functions (only if they don't exist)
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
ON CONFLICT (code) DO UPDATE
SET
    label = EXCLUDED.label,
    description = EXCLUDED.description,
    updated_at = NOW();

-- Verification
DO $$
DECLARE
    function_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO function_count FROM public.functions;
    RAISE NOTICE 'Functions table now contains % functions', function_count;
END $$;
