-- ========================================
-- Check and Add Multiple Roles to User
-- ========================================
-- This script helps you view and add roles to enable portal switching

-- Step 1: Check current user and their roles
SELECT
    p.email,
    p.full_name,
    array_agg(DISTINCT ur.role ORDER BY ur.role) as current_roles
FROM auth.users u
JOIN profiles p ON p.id = u.id
LEFT JOIN user_roles ur ON ur.user_id = u.id
GROUP BY p.email, p.full_name
ORDER BY p.email;

-- Step 2: View available portals for a specific user
-- Replace 'your-email@example.com' with the actual email
SELECT * FROM get_user_portals(
    (SELECT id FROM auth.users WHERE email = 'your-email@example.com')
);

-- ========================================
-- Step 3: Add OFFICE and FOREMAN roles to a user
-- ========================================
-- This allows the user to switch between both portals
-- Replace 'your-email@example.com' with the actual email

DO $$
DECLARE
    v_user_id UUID;
    v_email TEXT := 'your-email@example.com'; -- CHANGE THIS TO YOUR EMAIL
    v_roles_added TEXT[] := '{}';
BEGIN
    -- Get user ID
    SELECT id INTO v_user_id
    FROM auth.users
    WHERE email = v_email;

    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'User with email % not found', v_email;
    END IF;

    -- Add OFFICE role if not exists
    INSERT INTO user_roles (user_id, role)
    VALUES (v_user_id, 'OFFICE')
    ON CONFLICT (user_id, role) DO NOTHING;

    IF FOUND THEN
        v_roles_added := array_append(v_roles_added, 'OFFICE');
    END IF;

    -- Add FOREMAN role if not exists
    INSERT INTO user_roles (user_id, role)
    VALUES (v_user_id, 'FOREMAN')
    ON CONFLICT (user_id, role) DO NOTHING;

    IF FOUND THEN
        v_roles_added := array_append(v_roles_added, 'FOREMAN');
    END IF;

    -- Show result
    IF array_length(v_roles_added, 1) > 0 THEN
        RAISE NOTICE 'Added roles % to user %', v_roles_added, v_email;
    ELSE
        RAISE NOTICE 'User % already has all roles', v_email;
    END IF;

    -- Show current roles
    RAISE NOTICE 'Current roles for %:', v_email;
    FOR v_role IN
        SELECT role FROM user_roles WHERE user_id = v_user_id ORDER BY role
    LOOP
        RAISE NOTICE '  - %', v_role;
    END LOOP;
END $$;

-- Step 4: Verify the user now has multiple portals available
-- Replace 'your-email@example.com' with the actual email
SELECT
    p.email,
    p.full_name,
    portals.portal,
    portals.display_name,
    portals.route,
    portals.icon
FROM auth.users u
JOIN profiles p ON p.id = u.id
CROSS JOIN LATERAL get_user_portals(u.id) as portals
WHERE u.email = 'your-email@example.com'
ORDER BY portals.route;

-- ========================================
-- Alternative: Quick add for testing
-- ========================================
-- If you want to quickly test with a test account

-- Create a test user with multiple roles (if doesn't exist)
-- Note: This creates a profile entry, you'll need to set password in Supabase auth UI

-- INSERT INTO profiles (id, email, full_name, phone)
-- SELECT
--     gen_random_uuid(),
--     'test@example.com',
--     'Test User',
--     '+31612345678'
-- WHERE NOT EXISTS (SELECT 1 FROM profiles WHERE email = 'test@example.com')
-- RETURNING id;

-- Add both roles to test user
-- INSERT INTO user_roles (user_id, role)
-- SELECT
--     id,
--     'OFFICE'
-- FROM profiles
-- WHERE email = 'test@example.com'
-- ON CONFLICT (user_id, role) DO NOTHING;

-- INSERT INTO user_roles (user_id, role)
-- SELECT
--     id,
--     'FOREMAN'
-- FROM profiles
-- WHERE email = 'test@example.com'
-- ON CONFLICT (user_id, role) DO NOTHING;
