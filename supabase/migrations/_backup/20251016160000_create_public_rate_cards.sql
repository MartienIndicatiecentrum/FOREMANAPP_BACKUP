-- ========================================
-- MIGRATION: Create rate_cards in public schema
-- Created: 2025-10-16
-- Purpose: Move rate_cards from kantoor to public for API access
-- ========================================

-- Create or update rate_cards table in public schema
DO $$
BEGIN
    -- Create table if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM pg_tables WHERE schemaname = 'public' AND tablename = 'rate_cards') THEN
        -- Create rate_cards in public schema
        CREATE TABLE public.rate_cards (
            id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
            scope TEXT CHECK (scope IN ('GLOBAL', 'CLIENT', 'PROJECT')) DEFAULT 'GLOBAL',
            scope_id UUID,
            function_id UUID REFERENCES public.functions(id) ON DELETE CASCADE,
            machine_id UUID REFERENCES public.machines(id) ON DELETE CASCADE,
            rate_hour NUMERIC(10, 2),
            rate_day NUMERIC(10, 2),
            currency TEXT DEFAULT 'EUR',
            is_zzp_rate BOOLEAN DEFAULT false,
            valid_from DATE DEFAULT CURRENT_DATE,
            valid_until DATE,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
            updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );

        -- Create indexes
        CREATE INDEX IF NOT EXISTS idx_rate_cards_scope ON public.rate_cards(scope, scope_id);
        CREATE INDEX IF NOT EXISTS idx_rate_cards_function ON public.rate_cards(function_id);
        CREATE INDEX IF NOT EXISTS idx_rate_cards_machine ON public.rate_cards(machine_id);
        CREATE INDEX IF NOT EXISTS idx_rate_cards_dates ON public.rate_cards(valid_from, valid_until);
        CREATE INDEX IF NOT EXISTS idx_rate_cards_zzp ON public.rate_cards(function_id, is_zzp_rate, scope) WHERE is_zzp_rate = true;

        -- Copy data from kantoor.rate_cards if it exists
        IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname = 'kantoor' AND tablename = 'rate_cards') THEN
            INSERT INTO public.rate_cards
            SELECT * FROM kantoor.rate_cards
            ON CONFLICT (id) DO NOTHING;

            RAISE NOTICE 'Copied % rate_cards from kantoor to public schema', (SELECT COUNT(*) FROM kantoor.rate_cards);
        END IF;

        -- Enable RLS
        ALTER TABLE public.rate_cards ENABLE ROW LEVEL SECURITY;

        -- Create policies
        CREATE POLICY "Allow authenticated users to read rate_cards"
            ON public.rate_cards
            FOR SELECT
            TO authenticated
            USING (true);

        CREATE POLICY "Allow authenticated users to insert rate_cards"
            ON public.rate_cards
            FOR INSERT
            TO authenticated
            WITH CHECK (true);

        CREATE POLICY "Allow all authenticated users to manage rate_cards"
            ON public.rate_cards
            FOR ALL
            TO authenticated
            USING (true)
            WITH CHECK (true);

        RAISE NOTICE 'Created public.rate_cards table with RLS policies';
    ELSE
        RAISE NOTICE 'public.rate_cards already exists, updating structure';

        -- Add missing columns to existing table
        IF NOT EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_schema = 'public'
            AND table_name = 'rate_cards'
            AND column_name = 'is_zzp_rate'
        ) THEN
            ALTER TABLE public.rate_cards ADD COLUMN is_zzp_rate BOOLEAN DEFAULT false;
            RAISE NOTICE 'Added is_zzp_rate column';
        END IF;

        -- Ensure RLS is enabled
        ALTER TABLE public.rate_cards ENABLE ROW LEVEL SECURITY;

        -- Drop and recreate policies to ensure they're correct
        DROP POLICY IF EXISTS "Allow authenticated users to read rate_cards" ON public.rate_cards;
        DROP POLICY IF EXISTS "Allow authenticated users to insert rate_cards" ON public.rate_cards;
        DROP POLICY IF EXISTS "Allow office users to manage rate_cards" ON public.rate_cards;
        DROP POLICY IF EXISTS "Allow all authenticated users to manage rate_cards" ON public.rate_cards;

        CREATE POLICY "Allow authenticated users to read rate_cards"
            ON public.rate_cards
            FOR SELECT
            TO authenticated
            USING (true);

        CREATE POLICY "Allow authenticated users to insert rate_cards"
            ON public.rate_cards
            FOR INSERT
            TO authenticated
            WITH CHECK (true);

        CREATE POLICY "Allow all authenticated users to manage rate_cards"
            ON public.rate_cards
            FOR ALL
            TO authenticated
            USING (true)
            WITH CHECK (true);

        RAISE NOTICE 'Updated RLS policies';
    END IF;
END $$;

-- Create or replace the public view
CREATE OR REPLACE VIEW public.v_current_rates AS
SELECT
    rc.id,
    rc.scope,
    rc.scope_id,
    f.label as function_name,
    f.id as function_id,
    rc.is_zzp_rate,
    rc.rate_hour,
    rc.rate_day,
    rc.currency,
    rc.valid_from,
    rc.valid_until,
    CASE
        WHEN rc.scope = 'GLOBAL' THEN 'Global Rate'
        WHEN rc.scope = 'CLIENT' THEN c.name
        WHEN rc.scope = 'PROJECT' THEN p.name
    END as scope_name
FROM public.rate_cards rc
LEFT JOIN public.functions f ON rc.function_id = f.id
LEFT JOIN public.clients c ON rc.scope = 'CLIENT' AND rc.scope_id = c.id
LEFT JOIN public.projects p ON rc.scope = 'PROJECT' AND rc.scope_id = p.id
WHERE (rc.valid_from IS NULL OR rc.valid_from <= CURRENT_DATE)
  AND (rc.valid_until IS NULL OR rc.valid_until >= CURRENT_DATE)
ORDER BY
    f.label NULLS LAST,
    rc.is_zzp_rate,
    CASE rc.scope
        WHEN 'PROJECT' THEN 1
        WHEN 'CLIENT' THEN 2
        WHEN 'GLOBAL' THEN 3
    END;

-- Grant permissions on view
GRANT SELECT ON public.v_current_rates TO authenticated, anon;

-- Add comment
COMMENT ON VIEW public.v_current_rates IS 'Shows all currently valid rates with function names and scope information (public schema for API access)';

-- Verification
DO $$
DECLARE
    rate_card_count INTEGER;
    current_rates_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO rate_card_count FROM public.rate_cards;
    SELECT COUNT(*) INTO current_rates_count FROM public.v_current_rates;

    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'PUBLIC RATE_CARDS MIGRATION COMPLETE';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Rate cards in public schema: %', rate_card_count;
    RAISE NOTICE 'Current rates in view: %', current_rates_count;
    RAISE NOTICE '========================================';
END $$;
