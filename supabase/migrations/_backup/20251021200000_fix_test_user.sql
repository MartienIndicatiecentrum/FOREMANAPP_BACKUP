-- Fix test user creation with all required auth.users fields
-- First, delete the existing user if it exists
DELETE FROM public.user_roles WHERE user_id = '2e7781f9-64dd-47aa-bace-451e931066f9';
DELETE FROM public.profiles WHERE id = '2e7781f9-64dd-47aa-bace-451e931066f9';
DELETE FROM auth.users WHERE id = '2e7781f9-64dd-47aa-bace-451e931066f9';

-- Create test user with all required fields
INSERT INTO auth.users (
    instance_id,
    id,
    aud,
    role,
    email,
    encrypted_password,
    email_confirmed_at,
    recovery_sent_at,
    last_sign_in_at,
    raw_app_meta_data,
    raw_user_meta_data,
    created_at,
    updated_at,
    confirmation_token,
    email_change,
    email_change_token_new,
    recovery_token
) VALUES (
    '00000000-0000-0000-0000-000000000000',
    '2e7781f9-64dd-47aa-bace-451e931066f9',
    'authenticated',
    'authenticated',
    'admin.test@voormanapp.nl',
    crypt('Test123456!', gen_salt('bf')),
    NOW(),
    NOW(),
    NOW(),
    '{"provider":"email","providers":["email"]}',
    '{"full_name":"Admin Test"}',
    NOW(),
    NOW(),
    '',
    '',
    '',
    ''
);

-- Create profile for test user
INSERT INTO public.profiles (id, full_name, email, created_at, updated_at)
VALUES (
    '2e7781f9-64dd-47aa-bace-451e931066f9',
    'Admin Test',
    'admin.test@voormanapp.nl',
    NOW(),
    NOW()
);

-- Create role for test user
INSERT INTO public.user_roles (user_id, role, created_at)
VALUES (
    '2e7781f9-64dd-47aa-bace-451e931066f9',
    'OFFICE',
    NOW()
);

-- Also add FOREMAN role for testing
INSERT INTO public.user_roles (user_id, role, created_at)
VALUES (
    '2e7781f9-64dd-47aa-bace-451e931066f9',
    'FOREMAN',
    NOW()
)
ON CONFLICT (user_id, role) DO NOTHING;
