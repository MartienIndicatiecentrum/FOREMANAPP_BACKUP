-- Fix test user roles - Run this in Supabase SQL Editor
-- This will fix the timeout issue by adding missing roles

-- 1. Check if admin.test@voormanapp.nl exists and get their ID
DO $$
DECLARE
    test_user_id UUID;
    test_user_email TEXT := 'admin.test@voormanapp.nl';
BEGIN
    -- Get user ID
    SELECT id INTO test_user_id
    FROM auth.users
    WHERE email = test_user_email;

    IF test_user_id IS NULL THEN
        RAISE NOTICE 'User % not found. Please create the user first.', test_user_email;
    ELSE
        RAISE NOTICE 'Found user % with ID: %', test_user_email, test_user_id;

        -- Check current roles
        RAISE NOTICE 'Current roles:';
        PERFORM role FROM public.user_roles WHERE user_id = test_user_id;

        -- Add ADMIN role if not exists
        INSERT INTO public.user_roles (user_id, role)
        VALUES (test_user_id, 'ADMIN')
        ON CONFLICT (user_id, role) DO NOTHING;

        -- Add OFFICE role if not exists
        INSERT INTO public.user_roles (user_id, role)
        VALUES (test_user_id, 'OFFICE')
        ON CONFLICT (user_id, role) DO NOTHING;

        RAISE NOTICE 'Roles added successfully!';

        -- Test get_user_portals function
        RAISE NOTICE 'Testing get_user_portals function:';
        PERFORM * FROM get_user_portals(test_user_id);

        RAISE NOTICE 'All checks passed! User % should be able to login now.', test_user_email;
    END IF;
END $$;

-- 2. Verify the fix
SELECT
    u.email,
    ur.role,
    ur.created_at
FROM auth.users u
LEFT JOIN public.user_roles ur ON u.id = ur.user_id
WHERE u.email = 'admin.test@voormanapp.nl'
ORDER BY ur.role;

-- 3. Test get_user_portals function
SELECT * FROM get_user_portals(
    (SELECT id FROM auth.users WHERE email = 'admin.test@voormanapp.nl')
);
