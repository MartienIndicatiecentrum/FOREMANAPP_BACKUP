-- Fix auth user with proper password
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
) ON CONFLICT (id) DO UPDATE SET
  encrypted_password = crypt('Test123456!', gen_salt('bf')),
  email = 'admin.test@voormanapp.nl',
  email_confirmed_at = NOW(),
  aud = 'authenticated',
  role = 'authenticated';

-- Create identity record for email provider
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
) ON CONFLICT (provider, id) DO UPDATE SET
  identity_data = jsonb_build_object('sub', '2e7781f9-64dd-47aa-bace-451e931066f9', 'email', 'admin.test@voormanapp.nl'),
  last_sign_in_at = NOW();

-- Verify the user
SELECT 
  'User created:' as status,
  u.id,
  u.email,
  u.email_confirmed_at IS NOT NULL as email_confirmed,
  u.encrypted_password IS NOT NULL as has_password,
  ur.role as app_role
FROM auth.users u
LEFT JOIN public.user_roles ur ON ur.user_id = u.id
WHERE u.email = 'admin.test@voormanapp.nl';
