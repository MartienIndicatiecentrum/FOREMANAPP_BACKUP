-- ========================================
-- MIGRATION: Create Functions Table
-- Created: 2025-10-16
-- Purpose: Create missing functions table and populate with default functions
-- ========================================

-- ========================================
-- 1. CREATE FUNCTIONS TABLE
-- ========================================

CREATE TABLE IF NOT EXISTS public.functions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    code TEXT UNIQUE NOT NULL,
    label TEXT NOT NULL,
    description TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add missing columns if they don't exist
DO $$
BEGIN
    -- Add is_active column
    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
        AND table_name = 'functions'
        AND column_name = 'is_active'
    ) THEN
        ALTER TABLE public.functions
        ADD COLUMN is_active BOOLEAN DEFAULT TRUE;
    END IF;

    -- Add updated_at column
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

    -- Add created_at column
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

-- Indexes
CREATE INDEX IF NOT EXISTS idx_functions_code ON public.functions(code);
CREATE INDEX IF NOT EXISTS idx_functions_active ON public.functions(is_active);

-- Comments
COMMENT ON TABLE public.functions IS 'Lijst van functies/rollen voor personeel en tarieven';
COMMENT ON COLUMN public.functions.code IS 'Unieke code voor functie (bijv. TIMMERMAN, METSELAAR)';
COMMENT ON COLUMN public.functions.label IS 'Weergavenaam voor functie';
COMMENT ON COLUMN public.functions.is_active IS 'Geeft aan of functie nog actief gebruikt wordt';

-- ========================================
-- 2. ADD UPDATED_AT TRIGGER
-- ========================================

CREATE OR REPLACE TRIGGER update_functions_updated_at
    BEFORE UPDATE ON public.functions
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

-- ========================================
-- 3. INSERT DEFAULT FUNCTIONS
-- ========================================

INSERT INTO public.functions (code, label, description) VALUES
    ('VOORMAN', 'Voorman', 'Projectleider en teamcoördinator'),
    ('TIMMERMAN', 'Timmerman', 'Algemene timmerwerk en kozijnen'),
    ('METSELAAR', 'Metselaar', 'Metselwerk en voegwerk'),
    ('LOODGIETER', 'Loodgieter', 'Sanitair en leidingwerk'),
    ('ELECTRICIEN', 'Electriciën', 'Elektrische installaties'),
    ('SCHILDER', 'Schilder', 'Schilderwerk binnen en buiten'),
    ('STUKADOOR', 'Stukadoor', 'Pleisterwerk en afwerking'),
    ('TEGELZETTER', 'Tegelzetter', 'Tegelwerk vloeren en wanden'),
    ('GRONDWERKER', 'Grondwerker', 'Grondwerk en funderingen'),
    ('MONTEUR', 'Monteur', 'Algemene montage en assemblage'),
    ('HULPKRACHT', 'Hulpkracht', 'Algemene ondersteuning en hulpwerk'),
    ('KRAANMACHINIST', 'Kraanmachinist', 'Bedienen van kraanmachines'),
    ('HEFTRUCK_CHAUFFEUR', 'Heftruck Chauffeur', 'Bedienen van heftrucks'),
    ('CHAUFFEUR', 'Chauffeur', 'Transport en logistiek')
ON CONFLICT (code) DO NOTHING;

-- ========================================
-- 4. ENABLE RLS
-- ========================================

ALTER TABLE public.functions ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Allow authenticated users to read functions" ON public.functions;
DROP POLICY IF EXISTS "Allow office users to manage functions" ON public.functions;

-- Allow all authenticated users to read functions
CREATE POLICY "Allow authenticated users to read functions"
    ON public.functions
    FOR SELECT
    TO authenticated
    USING (true);

-- Allow authenticated users to manage functions (simplified for now)
CREATE POLICY "Allow authenticated users to manage functions"
    ON public.functions
    FOR ALL
    TO authenticated
    USING (true)
    WITH CHECK (true);

-- ========================================
-- VERIFICATION
-- ========================================

DO $$
DECLARE
    function_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO function_count FROM public.functions;

    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'FUNCTIONS TABLE CREATED';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Functions created: %', function_count;
    RAISE NOTICE '========================================';
END $$;
