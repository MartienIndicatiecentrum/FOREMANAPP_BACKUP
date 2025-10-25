-- ========================================
-- Add Roles to Test Admin User
-- ========================================
-- Email: admin@voormanapp.test
-- User ID: c6b64453-53c7-4f52-99d8-acecdd841d37
-- ========================================

DO $$
DECLARE
    v_user_id UUID := 'c6b64453-53c7-4f52-99d8-acecdd841d37';
    v_email TEXT := 'admin@voormanapp.test';
BEGIN
    -- Update profile
    INSERT INTO public.profiles (id, email, full_name, phone, active)
    VALUES (
        v_user_id,
        v_email,
        'Test Admin',
        '+31612345678',
        true
    )
    ON CONFLICT (id) DO UPDATE SET
        full_name = EXCLUDED.full_name,
        phone = EXCLUDED.phone,
        active = true,
        updated_at = NOW();

    RAISE NOTICE '✅ Profile updated';

    -- Add ADMIN role
    INSERT INTO public.user_roles (user_id, role)
    VALUES (v_user_id, 'ADMIN')
    ON CONFLICT (user_id, role) DO NOTHING;
    RAISE NOTICE '✅ ADMIN role added';

    -- Add OFFICE role
    INSERT INTO public.user_roles (user_id, role)
    VALUES (v_user_id, 'OFFICE')
    ON CONFLICT (user_id, role) DO NOTHING;
    RAISE NOTICE '✅ OFFICE role added';

    -- Add FOREMAN role
    INSERT INTO public.user_roles (user_id, role)
    VALUES (v_user_id, 'FOREMAN')
    ON CONFLICT (user_id, role) DO NOTHING;
    RAISE NOTICE '✅ FOREMAN role added';

    -- Add CLIENT role
    INSERT INTO public.user_roles (user_id, role)
    VALUES (v_user_id, 'CLIENT')
    ON CONFLICT (user_id, role) DO NOTHING;
    RAISE NOTICE '✅ CLIENT role added';

    RAISE NOTICE '====================================';
    RAISE NOTICE '🎉 All roles added successfully!';
    RAISE NOTICE '====================================';
END $$;

-- Verify roles
SELECT
    p.email,
    p.full_name,
    p.active,
    array_agg(DISTINCT ur.role ORDER BY ur.role) as roles,
    COUNT(DISTINCT ur.role) as role_count
FROM profiles p
LEFT JOIN user_roles ur ON ur.user_id = p.id
WHERE p.email = 'admin@voormanapp.test'
GROUP BY p.email, p.full_name, p.active;
