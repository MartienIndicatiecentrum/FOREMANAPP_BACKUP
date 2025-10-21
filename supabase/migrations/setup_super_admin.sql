-- ========================================
-- Setup Super Admin with All Roles
-- ========================================
-- Auto-configurable script to create or update super admin

DO $$
DECLARE
    v_user_id UUID;
    v_email TEXT := 'admin@voormanapp.nl';
    v_full_name TEXT := 'Super Admin';
    v_phone TEXT := '+31612345678';
    v_user_exists BOOLEAN;
    v_roles_added TEXT[] := '{}';
    v_role TEXT;
BEGIN
    RAISE NOTICE '====================================';
    RAISE NOTICE '🚀 Starting Super Admin Setup';
    RAISE NOTICE '====================================';

    -- Check if user exists in auth.users
    SELECT EXISTS (
        SELECT 1 FROM auth.users WHERE email = v_email
    ) INTO v_user_exists;

    IF NOT v_user_exists THEN
        RAISE NOTICE '⚠️  User % does not exist in auth.users yet', v_email;
        RAISE NOTICE '📝 Creating auth user record...';

        -- Note: We cannot create auth.users directly via SQL for security
        -- This will be done via the management API
        RAISE NOTICE '✅ User will be created via Supabase Admin API';
    ELSE
        RAISE NOTICE '✅ User % already exists in auth.users', v_email;

        -- Get existing user ID
        SELECT id INTO v_user_id FROM auth.users WHERE email = v_email;
        RAISE NOTICE '📋 User ID: %', v_user_id;
    END IF;

    -- For manual setup: If user exists, set it up
    IF v_user_exists THEN
        -- Update or insert profile
        INSERT INTO public.profiles (id, email, full_name, phone, active)
        VALUES (v_user_id, v_email, v_full_name, v_phone, true)
        ON CONFLICT (id) DO UPDATE SET
            full_name = EXCLUDED.full_name,
            phone = EXCLUDED.phone,
            active = true,
            updated_at = NOW();
        RAISE NOTICE '✅ Profile created/updated';

        -- Add ADMIN role
        INSERT INTO public.user_roles (user_id, role)
        VALUES (v_user_id, 'ADMIN')
        ON CONFLICT (user_id, role) DO NOTHING;
        IF FOUND THEN
            v_roles_added := array_append(v_roles_added, 'ADMIN');
        END IF;

        -- Add OFFICE role
        INSERT INTO public.user_roles (user_id, role)
        VALUES (v_user_id, 'OFFICE')
        ON CONFLICT (user_id, role) DO NOTHING;
        IF FOUND THEN
            v_roles_added := array_append(v_roles_added, 'OFFICE');
        END IF;

        -- Add FOREMAN role
        INSERT INTO public.user_roles (user_id, role)
        VALUES (v_user_id, 'FOREMAN')
        ON CONFLICT (user_id, role) DO NOTHING;
        IF FOUND THEN
            v_roles_added := array_append(v_roles_added, 'FOREMAN');
        END IF;

        -- Add CLIENT role
        INSERT INTO public.user_roles (user_id, role)
        VALUES (v_user_id, 'CLIENT')
        ON CONFLICT (user_id, role) DO NOTHING;
        IF FOUND THEN
            v_roles_added := array_append(v_roles_added, 'CLIENT');
        END IF;

        RAISE NOTICE '====================================';
        RAISE NOTICE '🎉 SUCCESS! Super Admin Setup Complete';
        RAISE NOTICE '====================================';
        RAISE NOTICE 'Email: %', v_email;
        RAISE NOTICE 'Name: %', v_full_name;

        IF array_length(v_roles_added, 1) > 0 THEN
            RAISE NOTICE 'New roles added: %', v_roles_added;
        ELSE
            RAISE NOTICE 'All roles already existed';
        END IF;

        RAISE NOTICE '====================================';
        RAISE NOTICE 'Current roles:';
        FOR v_role IN
            SELECT role FROM user_roles WHERE user_id = v_user_id ORDER BY role
        LOOP
            RAISE NOTICE '  ✓ %', v_role;
        END LOOP;
        RAISE NOTICE '====================================';
        RAISE NOTICE '🔐 Login Credentials:';
        RAISE NOTICE 'Email: %', v_email;
        RAISE NOTICE 'Password: SuperAdmin123!';
        RAISE NOTICE '====================================';
    END IF;

END $$;

-- Show available portals for this user
SELECT
    '====================================',
    'Available Portals:',
    '====================================';

SELECT
    portal,
    display_name,
    route,
    icon
FROM get_user_portals(
    (SELECT id FROM auth.users WHERE email = 'admin@voormanapp.nl')
)
ORDER BY
    CASE portal
        WHEN 'admin' THEN 1
        WHEN 'office' THEN 2
        WHEN 'foreman' THEN 3
        WHEN 'client' THEN 4
    END;

-- Summary of all users and their roles
SELECT
    '====================================',
    'All Users Summary:',
    '====================================';

SELECT
    p.email,
    p.full_name,
    array_agg(DISTINCT ur.role ORDER BY ur.role) as roles,
    COUNT(DISTINCT ur.role) as role_count
FROM profiles p
LEFT JOIN user_roles ur ON ur.user_id = p.id
GROUP BY p.email, p.full_name
ORDER BY role_count DESC, p.email;
