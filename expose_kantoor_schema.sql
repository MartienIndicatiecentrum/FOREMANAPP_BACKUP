-- Expose kantoor schema to PostgREST API
-- This allows the frontend to access kantoor.rate_cards and kantoor.v_current_rates

-- Add kantoor schema to the search path for API access
-- Note: This needs to be done in Supabase Dashboard > Settings > API

-- Alternative: Create a public view that accesses the kantoor data
-- This is a workaround if we can't expose the kantoor schema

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
FROM kantoor.rate_cards rc
JOIN public.functions f ON rc.function_id = f.id
LEFT JOIN public.clients c ON rc.scope = 'CLIENT' AND rc.scope_id = c.id
LEFT JOIN public.projects p ON rc.scope = 'PROJECT' AND rc.scope_id = p.id
WHERE (rc.valid_from IS NULL OR rc.valid_from <= CURRENT_DATE)
  AND (rc.valid_until IS NULL OR rc.valid_until >= CURRENT_DATE)
ORDER BY
    f.label,
    rc.is_zzp_rate,
    CASE rc.scope
        WHEN 'PROJECT' THEN 1
        WHEN 'CLIENT' THEN 2
        WHEN 'GLOBAL' THEN 3
    END;

-- Grant permissions
GRANT SELECT ON public.v_current_rates TO authenticated, anon;

-- Add comment
COMMENT ON VIEW public.v_current_rates IS 'Public view of current rates from kantoor schema for API access';
