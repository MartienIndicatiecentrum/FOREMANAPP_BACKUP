-- Check existing users
SELECT 'Existing users:' as info;
SELECT email, created_at FROM auth.users ORDER BY created_at DESC LIMIT 5;

-- Create admin user in auth.users using Supabase Auth API
-- Note: This needs to be done via Supabase Dashboard or Auth API
-- We'll create the profile and roles first, then the user via dashboard

-- Create profile for admin user (assuming user_id will be generated)
-- We'll use a specific UUID that we'll create via dashboard
DO $$
DECLARE
    admin_user_id uuid := 'f58e0a05-6060-48d8-be02-a0bc4131c263';
BEGIN
    -- Check if profile exists
    IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = admin_user_id) THEN
        INSERT INTO public.profiles (id, email, full_name, created_at, updated_at)
        VALUES (
            admin_user_id,
            'admin@voormanapp.demo',
            'Admin User',
            now(),
            now()
        );
        RAISE NOTICE 'Profile created for admin user';
    ELSE
        RAISE NOTICE 'Profile already exists';
    END IF;

    -- Add CLIENT role
    IF NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = admin_user_id AND role = 'CLIENT') THEN
        INSERT INTO public.user_roles (user_id, role)
        VALUES (admin_user_id, 'CLIENT');
        RAISE NOTICE 'CLIENT role added';
    ELSE
        RAISE NOTICE 'CLIENT role already exists';
    END IF;

    -- Check if clients exist
    IF EXISTS (SELECT 1 FROM public.clients LIMIT 1) THEN
        -- Add client access to first client
        INSERT INTO public.client_access (user_id, client_id, access_level)
        SELECT admin_user_id, id, 'ADMIN'
        FROM public.clients
        LIMIT 1
        ON CONFLICT DO NOTHING;
        RAISE NOTICE 'Client access configured';
    ELSE
        RAISE NOTICE 'No clients found - will need to create test data';
    END IF;

END $$;

-- Verify setup
SELECT 'Profile check:' as info;
SELECT * FROM public.profiles WHERE email = 'admin@voormanapp.demo';

SELECT 'Roles check:' as info;
SELECT * FROM public.user_roles WHERE user_id = 'f58e0a05-6060-48d8-be02-a0bc4131c263';

SELECT 'Client access check:' as info;
SELECT * FROM public.client_access WHERE user_id = 'f58e0a05-6060-48d8-be02-a0bc4131c263';
