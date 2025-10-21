-- ========================================
-- Create Test Admin User via SQL
-- ========================================
-- This script creates a test user in auth.users and assigns all roles

-- Step 1: Create the auth user
INSERT INTO auth.users (
    instance_id,
    id,
    aud,
    role,
    email,
    encrypted_password,
    email_confirmed_at,
    raw_app_meta_data,
    raw_user_meta_data,
    created_at,
    updated_at,
    confirmation_token,
    email_change,
    email_change_token_new,
    recovery_token
)
VALUES (
    '00000000-0000-0000-0000-000000000000',
    gen_random_uuid(),
    'authenticated',
    'authenticated',
    'admin@voormanapp.test',
    crypt('TestAdmin123!', gen_salt('bf')), -- Password: TestAdmin123!
    NOW(),
    '{"provider":"email","providers":["email"]}',
    '{}',
    NOW(),
    NOW(),
    '',
    '',
    '',
    ''
)
ON CONFLICT (email) DO NOTHING
RETURNING id, email;

-- Step 2: Get the user ID and assign all roles
DO $$
DECLARE
    v_user_id UUID;
    v_email TEXT := 'admin@voormanapp.test';
    v_full_name TEXT := 'Test Admin';
    v_phone TEXT := '+31612345678';
BEGIN
    -- Get user ID
    SELECT id INTO v_user_id
    FROM auth.users
    WHERE email = v_email;

    -- If user not found, raise error
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION '❌ Gebruiker met email % niet gevonden!', v_email;
    END IF;

    RAISE NOTICE '✅ Gevonden user: % (ID: %)', v_email, v_user_id;

    -- Create or update profile
    INSERT INTO public.profiles (id, email, full_name, phone, active)
    VALUES (v_user_id, v_email, v_full_name, v_phone, true)
    ON CONFLICT (id) DO UPDATE SET
        full_name = EXCLUDED.full_name,
        phone = EXCLUDED.phone,
        active = true,
        updated_at = NOW();

    RAISE NOTICE '✅ Profile bijgewerkt voor: %', v_email;

    -- Add ADMIN role
    INSERT INTO public.user_roles (user_id, role)
    VALUES (v_user_id, 'ADMIN')
    ON CONFLICT (user_id, role) DO NOTHING;
    RAISE NOTICE '✅ ADMIN rol toegevoegd';

    -- Add OFFICE role
    INSERT INTO public.user_roles (user_id, role)
    VALUES (v_user_id, 'OFFICE')
    ON CONFLICT (user_id, role) DO NOTHING;
    RAISE NOTICE '✅ OFFICE rol toegevoegd';

    -- Add FOREMAN role
    INSERT INTO public.user_roles (user_id, role)
    VALUES (v_user_id, 'FOREMAN')
    ON CONFLICT (user_id, role) DO NOTHING;
    RAISE NOTICE '✅ FOREMAN rol toegevoegd';

    -- Add CLIENT role
    INSERT INTO public.user_roles (user_id, role)
    VALUES (v_user_id, 'CLIENT')
    ON CONFLICT (user_id, role) DO NOTHING;
    RAISE NOTICE '✅ CLIENT rol toegevoegd';

    RAISE NOTICE '====================================';
    RAISE NOTICE '🎉 SUCCES! Test admin account aangemaakt!';
    RAISE NOTICE '====================================';
    RAISE NOTICE 'Email: %', v_email;
    RAISE NOTICE 'Password: TestAdmin123!';
    RAISE NOTICE 'Naam: %', v_full_name;
    RAISE NOTICE 'Rollen: ADMIN, OFFICE, FOREMAN, CLIENT';
    RAISE NOTICE '====================================';
    RAISE NOTICE 'Je kunt nu inloggen met deze credentials!';
    RAISE NOTICE '====================================';
END $$;

-- Verify the user was created
SELECT
    u.id,
    u.email,
    u.email_confirmed_at,
    p.full_name,
    array_agg(DISTINCT ur.role ORDER BY ur.role) as rollen
FROM auth.users u
LEFT JOIN public.profiles p ON p.id = u.id
LEFT JOIN public.user_roles ur ON ur.user_id = u.id
WHERE u.email = 'admin@voormanapp.test'
GROUP BY u.id, u.email, u.email_confirmed_at, p.full_name;
