-- Verificatie query voor functions en rate_cards
-- Voer deze uit in Supabase SQL Editor om te controleren

-- 1. Check hoeveel functies er zijn
SELECT
    COUNT(*) as total_functions,
    COUNT(*) FILTER (WHERE is_active = true) as active_functions
FROM public.functions;

-- 2. Toon alle beschikbare functies
SELECT
    code,
    label,
    description,
    is_active
FROM public.functions
ORDER BY label;

-- 3. Check rate_cards tabel structuur
SELECT
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'rate_cards'
ORDER BY ordinal_position;

-- 4. Check huidige tarieven view
SELECT
    COUNT(*) as total_rates
FROM public.v_current_rates;

-- 5. Toon alle huidige tarieven
SELECT
    function_name,
    is_zzp_rate,
    rate_hour,
    rate_day,
    scope_name
FROM public.v_current_rates
ORDER BY function_name, is_zzp_rate;
