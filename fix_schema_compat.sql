-- Compatibility fixes to align DB schema with frontend expectations

-- 1) staff.full_name expected by frontend joins
ALTER TABLE public.staff ADD COLUMN IF NOT EXISTS full_name TEXT;
UPDATE public.staff SET full_name = COALESCE(full_name, name);

-- 2) functions.label expected; current column is name
ALTER TABLE public.functions ADD COLUMN IF NOT EXISTS label TEXT;
UPDATE public.functions SET label = COALESCE(label, name);

-- 3) locations.active expected; current column is is_active
ALTER TABLE public.locations ADD COLUMN IF NOT EXISTS active BOOLEAN;
UPDATE public.locations SET active = COALESCE(active, is_active, true);

-- 4) machines.unit exists already; ensure type is TEXT for compatibility
-- (No change needed if already present)

-- 5) Provide v_saved_emails view used by frontend
CREATE OR REPLACE VIEW public.v_saved_emails AS
SELECT 
  id,
  template_name,
  subject,
  body,
  is_active,
  created_at,
  updated_at
FROM public.saved_emails;

-- 6) Fix get_user_portals ORDER BY issue with DISTINCT
CREATE OR REPLACE FUNCTION public.get_user_portals(p_user_id UUID)
RETURNS TABLE(
    portal TEXT,
    display_name TEXT,
    route TEXT,
    icon TEXT
) AS $$
BEGIN
    RETURN QUERY
    SELECT DISTINCT
        CASE ur.role
            WHEN 'ADMIN' THEN 'admin'
            WHEN 'OFFICE' THEN 'office'
            WHEN 'FOREMAN' THEN 'foreman'
            WHEN 'CLIENT' THEN 'client'
        END as portal,
        CASE ur.role
            WHEN 'ADMIN' THEN 'Admin Panel'
            WHEN 'OFFICE' THEN 'Kantoor Portaal'
            WHEN 'FOREMAN' THEN 'Voorman App'
            WHEN 'CLIENT' THEN 'Client Portal'
        END as display_name,
        CASE ur.role
            WHEN 'ADMIN' THEN '/admin'
            WHEN 'OFFICE' THEN '/office'
            WHEN 'FOREMAN' THEN '/foreman'
            WHEN 'CLIENT' THEN '/client'
        END as route,
        CASE ur.role
            WHEN 'ADMIN' THEN 'shield'
            WHEN 'OFFICE' THEN 'building'
            WHEN 'FOREMAN' THEN 'clipboard'
            WHEN 'CLIENT' THEN 'user'
        END as icon
    FROM public.user_roles ur
    WHERE ur.user_id = p_user_id
    ORDER BY portal;  -- Order by a selected column to satisfy DISTINCT
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Ensure RLS still permits reads on view
GRANT SELECT ON public.v_saved_emails TO anon, authenticated;


