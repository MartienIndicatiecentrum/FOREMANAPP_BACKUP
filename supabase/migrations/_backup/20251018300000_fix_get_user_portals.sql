-- Fix get_user_portals function
-- Issue: ORDER BY expressions must appear in SELECT DISTINCT list

CREATE OR REPLACE FUNCTION public.get_user_portals(p_user_id UUID)
RETURNS TABLE (
    portal TEXT,
    display_name TEXT,
    route TEXT,
    icon TEXT
) AS $$
BEGIN
    RETURN QUERY
    SELECT DISTINCT ON (ur.role)
        CASE ur.role
            WHEN 'ADMIN' THEN 'admin'
            WHEN 'OFFICE' THEN 'office'
            WHEN 'FOREMAN' THEN 'foreman'
            WHEN 'CLIENT' THEN 'client'
        END::TEXT as portal,
        CASE ur.role
            WHEN 'ADMIN' THEN 'Admin Panel'
            WHEN 'OFFICE' THEN 'Kantoorportaal'
            WHEN 'FOREMAN' THEN 'Voorman App'
            WHEN 'CLIENT' THEN 'Klantportaal'
        END::TEXT as display_name,
        CASE ur.role
            WHEN 'ADMIN' THEN '/admin'
            WHEN 'OFFICE' THEN '/office'
            WHEN 'FOREMAN' THEN '/foreman'
            WHEN 'CLIENT' THEN '/portal'
        END::TEXT as route,
        CASE ur.role
            WHEN 'ADMIN' THEN 'Shield'
            WHEN 'OFFICE' THEN 'Building2'
            WHEN 'FOREMAN' THEN 'ClipboardList'
            WHEN 'CLIENT' THEN 'FileCheck'
        END::TEXT as icon
    FROM public.user_roles ur
    WHERE ur.user_id = p_user_id
    ORDER BY ur.role,
        CASE ur.role
            WHEN 'ADMIN' THEN 1
            WHEN 'OFFICE' THEN 2
            WHEN 'FOREMAN' THEN 3
            WHEN 'CLIENT' THEN 4
        END;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION public.get_user_portals IS 'Get list of portals available to user based on their roles (fixed ORDER BY)';
