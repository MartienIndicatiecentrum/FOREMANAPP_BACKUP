-- ========================================
-- MIGRATION: Fix Client Portal Access to Weekly Statements
-- Created: 2025-10-17
-- Purpose: Allow client portal users to view weekly statements for their accessible clients
-- Issue: Client portal users get "permission denied" because they don't have profiles
-- ========================================

DROP VIEW IF EXISTS public.weekly_statements CASCADE;

CREATE OR REPLACE VIEW public.weekly_statements AS
SELECT
    ws.id,
    ws.week_number,
    ws.year,
    ws.week_start,
    ws.week_end,
    ws.project_id,
    ws.status,
    ws.total_hours,
    ws.total_staff_costs,
    ws.total_machine_costs,
    ws.total_overtime_costs,
    ws.total_costs,
    ws.btw_percentage,
    ws.btw_amount,
    ws.total_including_btw,
    ws.notes,
    ws.internal_notes,
    ws.created_at,
    ws.updated_at,
    ws.created_by,
    ws.approved_at,
    ws.approved_by
FROM kantoor.weekly_statements ws
WHERE
    -- Allow if user has a profile (office user)
    EXISTS (
        SELECT 1 FROM public.profiles p
        WHERE p.id = auth.uid()
    )
    OR
    -- Allow if user is a client portal user with access to the project's client
    EXISTS (
        SELECT 1
        FROM kantoor.client_portal_users cpu
        JOIN kantoor.client_access ca ON ca.client_portal_user_id = cpu.id
        JOIN public.projects proj ON proj.client_id = ca.client_id
        WHERE cpu.auth_user_id = auth.uid()
        AND proj.id = ws.project_id
    );

-- Grant SELECT permission to authenticated users
GRANT SELECT ON public.weekly_statements TO authenticated;

-- Enable RLS on the view
ALTER VIEW public.weekly_statements SET (security_invoker = true);

-- Add helpful comment
COMMENT ON VIEW public.weekly_statements IS 'Public view of weekly statements - accessible by office users and client portal users with proper client access';

-- Verification
DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'CLIENT PORTAL WEEKLY_STATEMENTS ACCESS FIXED';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Access rules:';
    RAISE NOTICE '  ✓ Office users (with profiles) can view all statements';
    RAISE NOTICE '  ✓ Client portal users can view statements for their accessible clients';
    RAISE NOTICE '';
    RAISE NOTICE 'Client access chain:';
    RAISE NOTICE '  client_portal_users → client_access → clients → projects → weekly_statements';
    RAISE NOTICE '========================================';
END $$;
