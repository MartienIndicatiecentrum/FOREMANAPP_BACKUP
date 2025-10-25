-- Create test users for test mode automation
-- These users are only needed in development/test environments

-- Define test user UUIDs (deterministic for test mode)
-- Using well-known UUIDs for test users
DO $$
DECLARE
  test_foreman_id UUID := '00000000-0000-0000-0000-000000000001';
  test_office_id UUID := '00000000-0000-0000-0000-000000000002';
  test_admin_id UUID := '00000000-0000-0000-0000-000000000003';
BEGIN
  -- Insert test user profiles if they don't exist
  INSERT INTO auth.users (
    id,
    email,
    encrypted_password,
    email_confirmed_at,
    created_at,
    updated_at,
    raw_app_meta_data,
    raw_user_meta_data,
    is_super_admin,
    role
  ) VALUES
    -- Test Foreman
    (test_foreman_id, 'test.foreman@voormanapp.test', crypt('test123', gen_salt('bf')), now(), now(), now(),
     '{"provider": "email", "providers": ["email"]}',
     '{"full_name": "Test Voorman"}',
     false, 'authenticated'),
    -- Test Office
    (test_office_id, 'test.office@voormanapp.test', crypt('test123', gen_salt('bf')), now(), now(), now(),
     '{"provider": "email", "providers": ["email"]}',
     '{"full_name": "Test Kantoor"}',
     false, 'authenticated'),
    -- Test Admin
    (test_admin_id, 'test.admin@voormanapp.test', crypt('test123', gen_salt('bf')), now(), now(), now(),
     '{"provider": "email", "providers": ["email"]}',
     '{"full_name": "Test Admin"}',
     false, 'authenticated')
  ON CONFLICT (id) DO NOTHING;

  -- Create profiles for test users
  INSERT INTO public.profiles (
    id,
    full_name,
    created_at,
    updated_at
  ) VALUES
    (test_foreman_id, 'Test Voorman', now(), now()),
    (test_office_id, 'Test Kantoor', now(), now()),
    (test_admin_id, 'Test Admin', now(), now())
  ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    updated_at = now();

  -- Assign roles to test users
  INSERT INTO public.user_roles (
    user_id,
    role,
    created_at
  ) VALUES
    (test_foreman_id, 'FOREMAN', now()),
    (test_office_id, 'OFFICE', now()),
    (test_admin_id, 'ADMIN', now())
  ON CONFLICT (user_id, role) DO NOTHING;
END $$;

-- Add comment for clarity
COMMENT ON TABLE auth.users IS 'Test users (test-*-id) are only for development/test automation';
