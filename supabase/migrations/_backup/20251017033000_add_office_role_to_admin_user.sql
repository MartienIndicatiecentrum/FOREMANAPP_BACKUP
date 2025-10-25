-- ========================================
-- MIGRATION: Add OFFICE Role to Admin User
-- Created: 2025-10-17
-- Purpose: Grant OFFICE access to martienstrik@hotmail.com
-- ========================================

DO $$
DECLARE
    admin_user_id UUID;
    existing_role_count INTEGER;
BEGIN
    -- Find the user ID for martienstrik@hotmail.com
    SELECT id INTO admin_user_id
    FROM auth.users
    WHERE email = 'martienstrik@hotmail.com'
    LIMIT 1;

    IF admin_user_id IS NULL THEN
        RAISE EXCEPTION 'User martienstrik@hotmail.com not found in auth.users';
    END IF;

    -- Check if user already has roles
    SELECT COUNT(*) INTO existing_role_count
    FROM public.user_roles
    WHERE user_id = admin_user_id;

    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'ADDING OFFICE ROLE TO ADMIN USER';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'User ID: %', admin_user_id;
    RAISE NOTICE 'Email: martienstrik@hotmail.com';
    RAISE NOTICE 'Existing roles: %', existing_role_count;

    -- Add OFFICE role if not exists
    INSERT INTO public.user_roles (user_id, role)
    VALUES (admin_user_id, 'OFFICE')
    ON CONFLICT (user_id, role) DO NOTHING;

    -- Also add ADMIN role for full access
    INSERT INTO public.user_roles (user_id, role)
    VALUES (admin_user_id, 'ADMIN')
    ON CONFLICT (user_id, role) DO NOTHING;

    RAISE NOTICE '';
    RAISE NOTICE 'Roles granted:';
    RAISE NOTICE '  ✓ OFFICE - Access to office portal';
    RAISE NOTICE '  ✓ ADMIN - Full system access';
    RAISE NOTICE '========================================';
END $$;

-- Verify the roles were added
SELECT
    u.email,
    ur.role,
    ur.created_at
FROM auth.users u
JOIN public.user_roles ur ON ur.user_id = u.id
WHERE u.email = 'martienstrik@hotmail.com'
ORDER BY ur.role;

-- ========================================
-- MIGRATION COMPLETE
-- ========================================
