-- Fix get_user_portals function
-- The issue: ORDER BY columns must appear in SELECT DISTINCT

CREATE OR REPLACE FUNCTION public.get_user_portals(p_user_id UUID)
RETURNS TABLE (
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
            WHEN 'OFFICE' THEN 'Kantoorportaal'
            WHEN 'FOREMAN' THEN 'Voorman App'
            WHEN 'CLIENT' THEN 'Klantportaal'
        END as display_name,
        CASE ur.role
            WHEN 'ADMIN' THEN '/admin'
            WHEN 'OFFICE' THEN '/office'
            WHEN 'FOREMAN' THEN '/foreman'
            WHEN 'CLIENT' THEN '/portal'
        END as route,
        CASE ur.role
            WHEN 'ADMIN' THEN 'Shield'
            WHEN 'OFFICE' THEN 'Building2'
            WHEN 'FOREMAN' THEN 'ClipboardList'
            WHEN 'CLIENT' THEN 'FileCheck'
        END as icon
    FROM public.user_roles ur
    WHERE ur.user_id = p_user_id
    ORDER BY
        portal;  -- Changed from ur.role to portal to match SELECT list
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION public.get_user_portals IS 'Get list of portals available to user based on their roles';

-- Test the function
SELECT * FROM get_user_portals(
    (SELECT id FROM auth.users WHERE email = 'admin@voormanapp.nl')
);
