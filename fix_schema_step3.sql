-- Step 3: Fix the get_user_portals function
-- Run this third

-- Drop the existing function first
DROP FUNCTION IF EXISTS public.get_user_portals(UUID);

-- Create the corrected function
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
    ORDER BY portal;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
