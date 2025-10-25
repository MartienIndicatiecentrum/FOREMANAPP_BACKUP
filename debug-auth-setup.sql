-- Complete auth setup debug script
-- Run this in Supabase SQL Editor or via psql

-- Step 1: Clean up existing records
DELETE FROM public.user_roles WHERE user_id = '2e7781f9-64dd-47aa-bace-451e931066f9';
DELETE FROM public.profiles WHERE id = '2e7781f9-64dd-47aa-bace-451e931066f9';
DELETE FROM auth.identities WHERE user_id = '2e7781f9-64dd-47aa-bace-451e931066f9';
DELETE FROM auth.users WHERE id = '2e7781f9-64dd-47aa-bace-451e931066f9';

-- Step 2: Create auth user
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
  role
) VALUES (
  '2e7781f9-64dd-47aa-bace-451e931066f9',
  '00000000-0000-0000-0000-000000000000',
  'admin.test@voormanapp.nl',
  crypt('Test123456!', gen_salt('bf')),
  NOW(),
  '{"provider":"email","providers":["email"]}',
  '{"full_name":"Admin Test"}',
  NOW(),
  NOW(),
  '',
  '',
  '',
  '',
  'authenticated',
  'authenticated'
);

-- Step 3: Create identity record for email provider
INSERT INTO auth.identities (
  id,
  user_id,
  identity_data,
  provider,
  last_sign_in_at,
  created_at,
  updated_at
) VALUES (
  '2e7781f9-64dd-47aa-bace-451e931066f9',
  '2e7781f9-64dd-47aa-bace-451e931066f9',
  jsonb_build_object('sub', '2e7781f9-64dd-47aa-bace-451e931066f9', 'email', 'admin.test@voormanapp.nl'),
  'email',
  NOW(),
  NOW(),
  NOW()
);

-- Step 4: Create profile
INSERT INTO public.profiles (id, full_name, created_at, updated_at)
VALUES (
  '2e7781f9-64dd-47aa-bace-451e931066f9',
  'Admin Test',
  NOW(),
  NOW()
);

-- Step 5: Create user role
INSERT INTO public.user_roles (user_id, role, created_at)
VALUES (
  '2e7781f9-64dd-47aa-bace-451e931066f9',
  'OFFICE',
  NOW()
);

-- Step 6: Verify everything
SELECT
  'Auth User' as table_name,
  u.id,
  u.email,
  u.email_confirmed_at IS NOT NULL as email_confirmed,
  u.encrypted_password IS NOT NULL as has_password,
  u.aud,
  u.role
FROM auth.users u
WHERE u.email = 'admin.test@voormanapp.nl'

UNION ALL

SELECT
  'Identity' as table_name,
  i.id,
  i.provider as email,
  i.last_sign_in_at IS NOT NULL as email_confirmed,
  true as has_password,
  i.provider as aud,
  '' as role
FROM auth.identities i
WHERE i.user_id = '2e7781f9-64dd-47aa-bace-451e931066f9'

UNION ALL

SELECT
  'Profile' as table_name,
  p.id,
  p.full_name as email,
  true as email_confirmed,
  true as has_password,
  '' as aud,
  '' as role
FROM public.profiles p
WHERE p.id = '2e7781f9-64dd-47aa-bace-451e931066f9'

UNION ALL

SELECT
  'User Role' as table_name,
  ur.user_id as id,
  ur.role as email,
  true as email_confirmed,
  true as has_password,
  '' as aud,
  ur.role
FROM public.user_roles ur
WHERE ur.user_id = '2e7781f9-64dd-47aa-bace-451e931066f9';
