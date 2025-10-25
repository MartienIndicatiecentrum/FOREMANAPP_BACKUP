-- ========================================
-- MIGRATION: Fix view security settings to use security definer
-- Created: 2025-10-17
-- Purpose: Change views from security_invoker to security_definer for proper access
-- Issue: Views with security_invoker may cause permission issues
-- ========================================

-- Update weekly_statements view to use security definer instead of security invoker
ALTER VIEW public.weekly_statements SET (security_invoker = false);
ALTER VIEW public.weekly_statements SET (security_barrier = false);

-- Update work_orders view to use security definer instead of security invoker
ALTER VIEW public.work_orders SET (security_invoker = false);
ALTER VIEW public.work_orders SET (security_barrier = false);

-- Verification
DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'VIEW SECURITY SETTINGS UPDATED';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Changed views to use security_definer mode';
    RAISE NOTICE 'This allows office users to query through views without RLS restrictions';
    RAISE NOTICE '';
    RAISE NOTICE 'Updated views:';
    RAISE NOTICE '  - public.weekly_statements';
    RAISE NOTICE '  - public.work_orders';
    RAISE NOTICE '========================================';
END $$;
