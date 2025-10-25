-- Create admin user via SQL for local development
-- Run with: psql postgresql://postgres:postgres@127.0.0.1:54322/postgres -f create_local_admin.sql

-- Step 1: Create auth user
-- Using pgcrypto for password hashing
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
) VALUES (
  '00000000-0000-0000-0000-000000000000',
  gen_random_uuid(),
  'authenticated',
  'authenticated',
  'admin@voormanapp.demo',
  crypt('Demo123456', gen_salt('bf')),
  NOW(),
  '{"provider":"email","providers":["email"]}',
  '{"full_name":"Admin User"}',
  NOW(),
  NOW(),
  '',
  '',
  '',
  ''
)
ON CONFLICT (email) DO UPDATE SET
  encrypted_password = EXCLUDED.encrypted_password,
  updated_at = NOW(),
  email_confirmed_at = NOW()
RETURNING id;

-- Store the user ID for later use
\set user_id (SELECT id FROM auth.users WHERE email = 'admin@voormanapp.demo')

-- Step 2: Create profile
INSERT INTO public.profiles (id, email, full_name)
SELECT id, email, 'Admin User'
FROM auth.users
WHERE email = 'admin@voormanapp.demo'
ON CONFLICT (id) DO UPDATE SET
  full_name = EXCLUDED.full_name,
  email = EXCLUDED.email;

-- Step 3: Add user roles (ADMIN, OFFICE, FOREMAN, CLIENT)
INSERT INTO public.user_roles (user_id, role)
SELECT u.id, r.role
FROM auth.users u
CROSS JOIN (
  VALUES ('ADMIN'), ('OFFICE'), ('FOREMAN'), ('CLIENT')
) AS r(role)
WHERE u.email = 'admin@voormanapp.demo'
ON CONFLICT (user_id, role) DO NOTHING;

-- Step 4: Create staff record
INSERT INTO public.staff (user_id, name, email, hourly_rate, zzp)
SELECT id, 'Admin User', email, 50.00, false
FROM auth.users
WHERE email = 'admin@voormanapp.demo'
ON CONFLICT (user_id) DO UPDATE SET
  name = EXCLUDED.name,
  email = EXCLUDED.email,
  hourly_rate = EXCLUDED.hourly_rate;

-- Step 5: Grant access to all clients
INSERT INTO public.client_access (client_id, user_id, access_level)
SELECT c.id, u.id, 'ADMIN'
FROM public.clients c
CROSS JOIN auth.users u
WHERE u.email = 'admin@voormanapp.demo'
ON CONFLICT (client_id, user_id) DO UPDATE SET
  access_level = EXCLUDED.access_level;

-- Show summary
SELECT
  '✅ Admin user created successfully!' as status,
  id as user_id,
  email,
  'Demo123456' as password
FROM auth.users
WHERE email = 'admin@voormanapp.demo';

SELECT
  '✅ Roles assigned:' as status,
  string_agg(role, ', ') as roles
FROM public.user_roles ur
JOIN auth.users u ON ur.user_id = u.id
WHERE u.email = 'admin@voormanapp.demo';

SELECT
  '✅ Client access granted:' as status,
  COUNT(*) as client_count
FROM public.client_access ca
JOIN auth.users u ON ca.user_id = u.id
WHERE u.email = 'admin@voormanapp.demo';

\echo '═══════════════════════════════════════════════'
\echo '📧 Email:    admin@voormanapp.demo'
\echo '🔑 Password: Demo123456'
\echo '👤 Name:     Admin User'
\echo '🎭 Roles:    ADMIN, OFFICE, FOREMAN, CLIENT'
\echo '═══════════════════════════════════════════════'
\echo '🌐 Login at: http://localhost:8080/portal/login'
