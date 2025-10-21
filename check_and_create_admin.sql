-- Check existing users and create admin user if needed
-- This script is safe to run multiple times

-- First, let's see what users exist
SELECT 'Existing users:' as info;
SELECT id, email, created_at, email_confirmed_at
FROM auth.users
ORDER BY created_at DESC
LIMIT 10;

-- Check user_roles table
SELECT 'Existing user roles:' as info;
SELECT ur.user_id, ur.role, au.email
FROM user_roles ur
LEFT JOIN auth.users au ON au.id = ur.user_id
ORDER BY ur.created_at DESC
LIMIT 10;

-- Create admin user if it doesn't exist
-- Note: This uses Supabase's admin API internally via auth.users insert
-- Password: AdminTest123!

DO $$
DECLARE
  v_user_id uuid;
  v_user_exists boolean;
BEGIN
  -- Check if user already exists
  SELECT EXISTS(
    SELECT 1 FROM auth.users WHERE email = 'admin.test@voormanapp.nl'
  ) INTO v_user_exists;

  IF NOT v_user_exists THEN
    RAISE NOTICE 'Creating admin user...';

    -- Insert into auth.users (this is normally done via Supabase Auth API)
    -- We'll use a direct insert for testing purposes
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
      'admin.test@voormanapp.nl',
      crypt('AdminTest123!', gen_salt('bf')), -- bcrypt hash
      NOW(),
      '{"provider":"email","providers":["email"]}',
      '{"full_name":"Admin Test"}',
      NOW(),
      NOW(),
      '',
      '',
      '',
      ''
    )
    RETURNING id INTO v_user_id;

    RAISE NOTICE 'Created user with ID: %', v_user_id;

    -- Create profile
    INSERT INTO profiles (id, email, full_name)
    VALUES (v_user_id, 'admin.test@voormanapp.nl', 'Admin Test')
    ON CONFLICT (id) DO NOTHING;

    -- Add all roles (ADMIN, OFFICE, FOREMAN)
    INSERT INTO user_roles (user_id, role)
    VALUES
      (v_user_id, 'ADMIN'),
      (v_user_id, 'OFFICE'),
      (v_user_id, 'FOREMAN')
    ON CONFLICT (user_id, role) DO NOTHING;

    RAISE NOTICE 'Admin user created successfully!';
  ELSE
    RAISE NOTICE 'Admin user already exists';
  END IF;
END $$;

-- Verify the user was created
SELECT 'Final verification:' as info;
SELECT au.id, au.email, ur.role
FROM auth.users au
LEFT JOIN user_roles ur ON ur.user_id = au.id
WHERE au.email = 'admin.test@voormanapp.nl';
