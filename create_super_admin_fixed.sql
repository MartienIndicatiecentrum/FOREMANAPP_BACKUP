-- ============================================
-- CREATE SUPER ADMIN - FIXED VERSION
-- ============================================
-- Email: superadmin@test.nl
-- Password: SuperAdmin123!
-- ============================================

DO $$
DECLARE
  v_user_id UUID;
  v_encrypted_password TEXT;
  v_staff_id UUID;
  v_client_id UUID;
  v_user_exists BOOLEAN;
BEGIN
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  RAISE NOTICE 'Creating Super Admin User...';
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';

  -- Check if user already exists
  SELECT EXISTS (
    SELECT 1 FROM auth.users WHERE email = 'superadmin@test.nl'
  ) INTO v_user_exists;

  IF v_user_exists THEN
    -- Get existing user ID
    SELECT id INTO v_user_id FROM auth.users WHERE email = 'superadmin@test.nl';
    RAISE NOTICE '⚠️  User already exists, using existing ID: %', v_user_id;
  ELSE
    -- Generate new UUID and password hash
    v_user_id := gen_random_uuid();
    -- Use crypt function to generate bcrypt hash
    v_encrypted_password := crypt('SuperAdmin123!', gen_salt('bf'));

    -- Create new auth user
    INSERT INTO auth.users (
      id,
      instance_id,
      email,
      encrypted_password,
      email_confirmed_at,
      raw_app_meta_data,
      raw_user_meta_data,
      aud,
      role,
      created_at,
      updated_at,
      confirmation_token,
      recovery_token
    ) VALUES (
      v_user_id,
      '00000000-0000-0000-0000-000000000000',
      'superadmin@test.nl',
      v_encrypted_password,
      NOW(),
      '{"provider":"email","providers":["email"]}',
      '{"full_name":"Super Admin"}',
      'authenticated',
      'authenticated',
      NOW(),
      NOW(),
      '',
      ''
    );

    RAISE NOTICE '✅ 1. Auth user created: %', v_user_id;
  END IF;

  -- ============================================
  -- 2. CREATE PROFILE
  -- ============================================
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (v_user_id, 'superadmin@test.nl', 'Super Admin')
  ON CONFLICT (id) DO UPDATE
  SET full_name = EXCLUDED.full_name,
      email = EXCLUDED.email;

  RAISE NOTICE '✅ 2. Profile created/updated';

  -- ============================================
  -- 3. ADD ALL ROLES
  -- ============================================
  INSERT INTO public.user_roles (user_id, role) VALUES (v_user_id, 'ADMIN')
    ON CONFLICT (user_id, role) DO NOTHING;
  INSERT INTO public.user_roles (user_id, role) VALUES (v_user_id, 'OFFICE')
    ON CONFLICT (user_id, role) DO NOTHING;
  INSERT INTO public.user_roles (user_id, role) VALUES (v_user_id, 'FOREMAN')
    ON CONFLICT (user_id, role) DO NOTHING;
  INSERT INTO public.user_roles (user_id, role) VALUES (v_user_id, 'CLIENT')
    ON CONFLICT (user_id, role) DO NOTHING;

  RAISE NOTICE '✅ 3. All roles added (ADMIN, OFFICE, FOREMAN, CLIENT)';

  -- ============================================
  -- 4. CREATE STAFF ENTRY
  -- ============================================
  INSERT INTO public.staff (user_id, name, email, hourly_rate, zzp, is_active)
  VALUES (v_user_id, 'Super Admin', 'superadmin@test.nl', 75.00, false, true)
  ON CONFLICT (email) DO UPDATE
  SET user_id = EXCLUDED.user_id,
      name = EXCLUDED.name
  RETURNING id INTO v_staff_id;

  RAISE NOTICE '✅ 4. Staff entry created: %', v_staff_id;

  -- ============================================
  -- 5. CREATE CLIENT PORTAL USER
  -- ============================================
  INSERT INTO public.client_portal_users (id, email, full_name, is_active)
  VALUES (v_user_id, 'superadmin@test.nl', 'Super Admin', true)
  ON CONFLICT (id) DO UPDATE
  SET full_name = EXCLUDED.full_name,
      is_active = EXCLUDED.is_active;

  RAISE NOTICE '✅ 5. Client portal user created';

  -- ============================================
  -- 6. LINK TO CLIENT
  -- ============================================
  SELECT id INTO v_client_id FROM public.clients LIMIT 1;

  IF v_client_id IS NOT NULL THEN
    INSERT INTO public.user_client_access (user_id, client_id, can_approve, can_reject, can_view_history)
    VALUES (v_user_id, v_client_id, true, true, true)
    ON CONFLICT (user_id, client_id) DO UPDATE
    SET can_approve = true,
        can_reject = true,
        can_view_history = true;

    RAISE NOTICE '✅ 6. Client access granted';
  END IF;

  -- ============================================
  -- SUMMARY
  -- ============================================
  RAISE NOTICE '';
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  RAISE NOTICE '✅ SUPER ADMIN CREATED SUCCESSFULLY!';
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  RAISE NOTICE '';
  RAISE NOTICE '📧 Email: superadmin@test.nl';
  RAISE NOTICE '🔑 Password: SuperAdmin123!';
  RAISE NOTICE '👤 User ID: %', v_user_id;
  RAISE NOTICE '';
  RAISE NOTICE '🎯 Portal Access:';
  RAISE NOTICE '   ✅ Admin Panel → /admin';
  RAISE NOTICE '   ✅ Office Portal → /office';
  RAISE NOTICE '   ✅ Foreman App → /foreman';
  RAISE NOTICE '   ✅ Client Portal → /client';
  RAISE NOTICE '';
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';

END $$;
