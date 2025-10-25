-- Fix get_user_portals function SQL syntax error
-- Migration: Fix ORDER BY clause in get_user_portals function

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
    ORDER BY portal; -- Fixed: Use alias instead of ur.role
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
