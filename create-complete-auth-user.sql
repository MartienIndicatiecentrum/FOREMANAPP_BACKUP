-- Complete auth user setup for local Supabase
-- Run this in Supabase Studio SQL Editor: http://127.0.0.1:54323

-- Step 1: Clean up any existing records
DELETE FROM public.user_roles WHERE user_id = '2e7781f9-64dd-47aa-bace-451e931066f9';
DELETE FROM public.profiles WHERE id = '2e7781f9-64dd-47aa-bace-451e931066f9';
DELETE FROM auth.identities WHERE user_id = '2e7781f9-64dd-47aa-bace-451e931066f9';
DELETE FROM auth.users WHERE id = '2e7781f9-64dd-47aa-bace-451e931066f9';

-- Step 2: Create auth.users record with ALL required fields
INSERT INTO auth.users (
  id,
  instance_id,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at,
  confirmation_token,
  recovery_token,
  email_change_token_new,
  email_change,
  aud,
  role,
  is_sso_user,
  confirmed_at
) VALUES (
  '2e7781f9-64dd-47aa-bace-451e931066f9'::uuid,
  '00000000-0000-0000-0000-000000000000'::uuid,
  'admin.test@voormanapp.nl',
  crypt('Test123456!', gen_salt('bf')),
  NOW(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  '{"full_name":"Admin Test"}'::jsonb,
  NOW(),
  NOW(),
  '',
  '',
  '',
  '',
  'authenticated',
  'authenticated',
  false,
  NOW()
);

-- Step 3: Create auth.identities record (CRITICAL for email/password login)
INSERT INTO auth.identities (
  id,
  user_id,
  identity_data,
  provider,
  last_sign_in_at,
  created_at,
  updated_at,
  provider_id,
  email
) VALUES (
  gen_random_uuid(),
  '2e7781f9-64dd-47aa-bace-451e931066f9'::uuid,
  jsonb_build_object(
    'sub', '2e7781f9-64dd-47aa-bace-451e931066f9',
    'email', 'admin.test@voormanapp.nl',
    'email_verified', true,
    'phone_verified', false
  ),
  'email',
  NOW(),
  NOW(),
  NOW(),
  '2e7781f9-64dd-47aa-bace-451e931066f9',
  'admin.test@voormanapp.nl'
);

-- Step 4: Create public.profiles record
INSERT INTO public.profiles (id, full_name, created_at, updated_at)
VALUES (
  '2e7781f9-64dd-47aa-bace-451e931066f9'::uuid,
  'Admin Test',
  NOW(),
  NOW()
);

-- Step 5: Create public.user_roles record
INSERT INTO public.user_roles (user_id, role, created_at)
VALUES (
  '2e7781f9-64dd-47aa-bace-451e931066f9'::uuid,
  'OFFICE',
  NOW()
);

-- Step 6: Verify all records were created successfully
SELECT 'auth.users' as table_name, id, email, encrypted_password IS NOT NULL as has_password
FROM auth.users WHERE id = '2e7781f9-64dd-47aa-bace-451e931066f9'
UNION ALL
SELECT 'auth.identities', id::text, provider, email IS NOT NULL
FROM auth.identities WHERE user_id = '2e7781f9-64dd-47aa-bace-451e931066f9'
UNION ALL
SELECT 'public.profiles', id::text, full_name, true
FROM public.profiles WHERE id = '2e7781f9-64dd-47aa-bace-451e931066f9'
UNION ALL
SELECT 'public.user_roles', user_id::text, role, true
FROM public.user_roles WHERE user_id = '2e7781f9-64dd-47aa-bace-451e931066f9';
