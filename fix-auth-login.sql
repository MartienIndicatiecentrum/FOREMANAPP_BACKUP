-- Fix auth user for login
-- Run this in Supabase Studio SQL Editor: http://127.0.0.1:54323

-- Step 1: Clean up existing auth records
DELETE FROM auth.identities WHERE user_id = '2e7781f9-64dd-47aa-bace-451e931066f9';
DELETE FROM auth.users WHERE id = '2e7781f9-64dd-47aa-bace-451e931066f9';

-- Step 2: Create auth user with proper password hash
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

-- Step 3: Create identity record (REQUIRED for email/password login)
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

-- Step 4: Verify user creation
SELECT
  'Auth User' as check_type,
  u.id,
  u.email,
  u.email_confirmed_at IS NOT NULL as email_confirmed,
  u.encrypted_password IS NOT NULL as has_password,
  u.confirmed_at IS NOT NULL as confirmed,
  u.aud,
  u.role
FROM auth.users u
WHERE u.email = 'admin.test@voormanapp.nl';

-- Step 5: Verify identity
SELECT
  'Identity' as check_type,
  i.id,
  i.user_id,
  i.provider,
  i.email,
  i.identity_data->>'email' as identity_email
FROM auth.identities i
WHERE i.user_id = '2e7781f9-64dd-47aa-bace-451e931066f9';

-- Step 6: Verify profile
SELECT
  'Profile' as check_type,
  p.id,
  p.full_name
FROM public.profiles p
WHERE p.id = '2e7781f9-64dd-47aa-bace-451e931066f9';

-- Step 7: Verify user role
SELECT
  'User Role' as check_type,
  ur.user_id,
  ur.role
FROM public.user_roles ur
WHERE ur.user_id = '2e7781f9-64dd-47aa-bace-451e931066f9';
