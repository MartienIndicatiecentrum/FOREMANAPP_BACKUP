-- Recreate admin user after database reset
-- This ensures the admin user exists with correct credentials

-- Clean up existing admin user data
DELETE FROM public.user_roles WHERE user_id = '328d66eb-94c9-4cfc-bdee-f8c4bc9b3fc6'::uuid;
DELETE FROM public.profiles WHERE id = '328d66eb-94c9-4cfc-bdee-f8c4bc9b3fc6'::uuid;
DELETE FROM auth.identities WHERE user_id = '328d66eb-94c9-4cfc-bdee-f8c4bc9b3fc6'::uuid;
DELETE FROM auth.users WHERE id = '328d66eb-94c9-4cfc-bdee-f8c4bc9b3fc6'::uuid;

-- Create admin user in auth.users
INSERT INTO auth.users (
  id,
  instance_id,
  email,
  encrypted_password,
  email_confirmed_at,
  email_change,
  email_change_token_new,
  email_change_token_current,
  email_change_confirm_status,
  phone_change,
  phone_change_token,
  reauthentication_token,
  is_sso_user,
  is_anonymous,
  created_at,
  updated_at,
  raw_app_meta_data,
  raw_user_meta_data,
  is_super_admin,
  role,
  aud,
  confirmation_token,
  recovery_token
) VALUES (
  '328d66eb-94c9-4cfc-bdee-f8c4bc9b3fc6'::uuid,
  '00000000-0000-0000-0000-000000000000'::uuid,
  'admin@voormanapp.demo',
  crypt('Demo123456!', gen_salt('bf')),
  NOW(),
  '',
  '',
  '',
  0,
  '',
  '',
  '',
  false,
  false,
  NOW(),
  NOW(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  '{"name":"Admin Demo User"}'::jsonb,
  false,
  'authenticated',
  'authenticated',
  '',
  ''
);

-- Create identity for admin user
INSERT INTO auth.identities (
  id,
  provider_id,
  user_id,
  identity_data,
  provider,
  last_sign_in_at,
  created_at,
  updated_at
) VALUES (
  '328d66eb-94c9-4cfc-bdee-f8c4bc9b3fc6',
  '328d66eb-94c9-4cfc-bdee-f8c4bc9b3fc6',
  '328d66eb-94c9-4cfc-bdee-f8c4bc9b3fc6'::uuid,
  jsonb_build_object('sub', '328d66eb-94c9-4cfc-bdee-f8c4bc9b3fc6', 'email', 'admin@voormanapp.demo'),
  'email',
  NOW(),
  NOW(),
  NOW()
);

-- Create profile for admin user
INSERT INTO public.profiles (
  id,
  email,
  full_name,
  created_at,
  updated_at
) VALUES (
  '328d66eb-94c9-4cfc-bdee-f8c4bc9b3fc6'::uuid,
  'admin@voormanapp.demo',
  'Admin Demo User',
  NOW(),
  NOW()
);

-- Add all roles to admin user
INSERT INTO public.user_roles (user_id, role) VALUES
  ('328d66eb-94c9-4cfc-bdee-f8c4bc9b3fc6'::uuid, 'ADMIN'),
  ('328d66eb-94c9-4cfc-bdee-f8c4bc9b3fc6'::uuid, 'FOREMAN'),
  ('328d66eb-94c9-4cfc-bdee-f8c4bc9b3fc6'::uuid, 'OFFICE');

-- Verify admin user was created
SELECT
  u.id,
  u.email,
  u.email_confirmed_at,
  array_agg(ur.role) as roles
FROM auth.users u
LEFT JOIN public.user_roles ur ON ur.user_id = u.id
WHERE u.email = 'admin@voormanapp.demo'
GROUP BY u.id, u.email, u.email_confirmed_at;
