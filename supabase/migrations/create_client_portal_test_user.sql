-- Migration: Create Client Portal Test User
-- Purpose: Create test user for client portal with credentials klantportaal@test.nl / klantportaal
-- Date: 2025-10-16

-- Step 1: Create auth user
-- Note: In Supabase, we need to use the auth admin API or dashboard to create users
-- This migration will create the client_portal_users and client_access records
-- You'll need to create the auth user manually first via Supabase dashboard

-- First, let's ensure we have a test client to link to
INSERT INTO kantoor.clients (name, contact_email, contact_phone, address, city, postal_code, active)
VALUES ('Test Klant BV', 'klantportaal@test.nl', '+31612345678', 'Teststraat 1', 'Amsterdam', '1234AB', true)
ON CONFLICT (name) DO NOTHING;

-- Create the client_portal_users record
-- Note: You need to replace 'AUTH_USER_ID_HERE' with the actual auth user ID after creating the user
-- The auth user should be created with email: klantportaal@test.nl and password: klantportaal

-- For now, we'll create a placeholder that you can update
DO $$
DECLARE
  test_client_id UUID;
  test_auth_user_id UUID;
BEGIN
  -- Get the test client ID
  SELECT id INTO test_client_id FROM kantoor.clients WHERE name = 'Test Klant BV' LIMIT 1;

  -- Note: You need to manually create the auth user first in Supabase Auth dashboard
  -- Email: klantportaal@test.nl
  -- Password: klantportaal
  -- Then update this script with the actual auth_user_id

  -- For demonstration, we'll leave a comment on how to get the auth user ID
  -- You can get it by running: SELECT id FROM auth.users WHERE email = 'klantportaal@test.nl';

  -- After creating the auth user, uncomment and update the following:
  /*
  SELECT id INTO test_auth_user_id FROM auth.users WHERE email = 'klantportaal@test.nl';

  -- Create client portal user
  INSERT INTO kantoor.client_portal_users (
    auth_user_id,
    email,
    full_name,
    phone,
    job_title,
    active,
    email_verified,
    created_at,
    updated_at
  ) VALUES (
    test_auth_user_id,
    'klantportaal@test.nl',
    'Test Gebruiker',
    '+31612345678',
    'Test Beheerder',
    true,
    true,
    NOW(),
    NOW()
  )
  ON CONFLICT (auth_user_id) DO NOTHING;

  -- Grant access to the test client
  INSERT INTO kantoor.client_access (
    client_portal_user_id,
    client_id,
    can_approve,
    can_reject,
    can_view_history,
    created_at
  )
  SELECT
    cpu.id,
    test_client_id,
    true,
    true,
    true,
    NOW()
  FROM kantoor.client_portal_users cpu
  WHERE cpu.email = 'klantportaal@test.nl'
  ON CONFLICT (client_portal_user_id, client_id) DO NOTHING;
  */

  RAISE NOTICE 'Test client created. Now create auth user in Supabase dashboard and uncomment the migration code.';
END $$;
