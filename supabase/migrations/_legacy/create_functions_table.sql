-- Quick fix to create functions table
-- Run this directly on the database

BEGIN;

-- Create functions table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.functions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    code TEXT UNIQUE NOT NULL,
    label TEXT NOT NULL,
    description TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_functions_code ON public.functions(code);
CREATE INDEX IF NOT EXISTS idx_functions_active ON public.functions(is_active);

-- Add comments
COMMENT ON TABLE public.functions IS 'Lijst van functies/rollen voor personeel en tarieven';
COMMENT ON COLUMN public.functions.code IS 'Unieke code voor functie (bijv. TIMMERMAN, METSELAAR)';
COMMENT ON COLUMN public.functions.label IS 'Weergavenaam voor functie';

-- Add trigger for updated_at
CREATE OR REPLACE TRIGGER update_functions_updated_at
    BEFORE UPDATE ON public.functions
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

-- Insert default functions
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

-- Enable RLS
ALTER TABLE public.functions ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Allow authenticated users to read functions" ON public.functions;
DROP POLICY IF EXISTS "Allow office users to manage functions" ON public.functions;

-- Create policies
CREATE POLICY "Allow authenticated users to read functions"
    ON public.functions
    FOR SELECT
    TO authenticated
    USING (true);

CREATE POLICY "Allow office users to manage functions"
    ON public.functions
    FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE profiles.id = auth.uid()
            AND profiles.role = 'office'
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE profiles.id = auth.uid()
            AND profiles.role = 'office'
        )
    );

COMMIT;

-- Verification
SELECT 'Functions table created with ' || COUNT(*) || ' functions' as result
FROM public.functions;
