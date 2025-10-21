-- ============================================
-- CREATE SUPER ADMIN WITH ALL PORTAL ACCESS
-- ============================================
-- This admin can access: Admin Panel, Office, Foreman, and Client Portal
-- Email: superadmin@test.nl
-- Password: SuperAdmin123!
-- ============================================

-- First, we need to create the user in auth.users (via CLI)
-- Then this script adds all the necessary roles and links

DO $$
DECLARE
  v_user_id UUID;
  v_staff_id UUID;
  v_client_id UUID;
BEGIN
  -- Get the user ID (should be created via CLI first)
  SELECT id INTO v_user_id
  FROM auth.users
  WHERE email = 'superadmin@test.nl';

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'User superadmin@test.nl not found. Please create via CLI first.';
  END IF;

  RAISE NOTICE 'Found user: %', v_user_id;

  -- ============================================
  -- 1. CREATE PROFILE
  -- ============================================
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (v_user_id, 'superadmin@test.nl', 'Super Admin')
  ON CONFLICT (id) DO UPDATE
  SET full_name = EXCLUDED.full_name,
      email = EXCLUDED.email;

  RAISE NOTICE '✅ Profile created';

  -- ============================================
  -- 2. ADD ALL ROLES
  -- ============================================
  -- Admin role
  INSERT INTO public.user_roles (user_id, role)
  VALUES (v_user_id, 'ADMIN')
  ON CONFLICT (user_id, role) DO NOTHING;

  -- Office role
  INSERT INTO public.user_roles (user_id, role)
  VALUES (v_user_id, 'OFFICE')
  ON CONFLICT (user_id, role) DO NOTHING;

  -- Foreman role
  INSERT INTO public.user_roles (user_id, role)
  VALUES (v_user_id, 'FOREMAN')
  ON CONFLICT (user_id, role) DO NOTHING;

  -- Client role
  INSERT INTO public.user_roles (user_id, role)
  VALUES (v_user_id, 'CLIENT')
  ON CONFLICT (user_id, role) DO NOTHING;

  RAISE NOTICE '✅ All roles added (ADMIN, OFFICE, FOREMAN, CLIENT)';

  -- ============================================
  -- 3. CREATE STAFF ENTRY FOR FOREMAN ACCESS
  -- ============================================
  INSERT INTO public.staff (user_id, name, email, hourly_rate, zzp, is_active)
  VALUES (v_user_id, 'Super Admin', 'superadmin@test.nl', 75.00, false, true)
  ON CONFLICT (email) DO UPDATE
  SET user_id = EXCLUDED.user_id,
      name = EXCLUDED.name
  RETURNING id INTO v_staff_id;

  RAISE NOTICE '✅ Staff entry created: %', v_staff_id;

  -- ============================================
  -- 4. CREATE CLIENT PORTAL USER FOR CLIENT ACCESS
  -- ============================================
  INSERT INTO public.client_portal_users (id, email, full_name, is_active)
  VALUES (v_user_id, 'superadmin@test.nl', 'Super Admin', true)
  ON CONFLICT (id) DO UPDATE
  SET full_name = EXCLUDED.full_name,
      is_active = EXCLUDED.is_active;

  RAISE NOTICE '✅ Client portal user created';

  -- ============================================
  -- 5. LINK TO CLIENT FOR CLIENT PORTAL ACCESS
  -- ============================================
  -- Link to first available client (Gemeente Amsterdam)
  SELECT id INTO v_client_id FROM public.clients LIMIT 1;

  IF v_client_id IS NOT NULL THEN
    INSERT INTO public.user_client_access (user_id, client_id, can_approve, can_reject, can_view_history)
    VALUES (v_user_id, v_client_id, true, true, true)
    ON CONFLICT (user_id, client_id) DO UPDATE
    SET can_approve = true,
        can_reject = true,
        can_view_history = true;

    RAISE NOTICE '✅ Client access granted for client: %', v_client_id;
  END IF;

  -- ============================================
  -- 6. VERIFICATION
  -- ============================================
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  RAISE NOTICE '✅ SUPER ADMIN CREATED SUCCESSFULLY!';
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
  RAISE NOTICE '';
  RAISE NOTICE '📧 Email: superadmin@test.nl';
  RAISE NOTICE '🔑 Password: SuperAdmin123!';
  RAISE NOTICE '👤 User ID: %', v_user_id;
  RAISE NOTICE '';
  RAISE NOTICE '🎯 Portal Access:';
  RAISE NOTICE '   ✅ Admin Panel (/admin)';
  RAISE NOTICE '   ✅ Office Portal (/office)';
  RAISE NOTICE '   ✅ Foreman App (/foreman)';
  RAISE NOTICE '   ✅ Client Portal (/client)';
  RAISE NOTICE '';
  RAISE NOTICE '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━';

END $$;

-- Verify the setup
SELECT
  u.email,
  u.id as user_id,
  array_agg(DISTINCT ur.role) as roles,
  s.id as staff_id,
  cpu.id as client_portal_user_id
FROM auth.users u
LEFT JOIN public.user_roles ur ON ur.user_id = u.id
LEFT JOIN public.staff s ON s.user_id = u.id
LEFT JOIN public.client_portal_users cpu ON cpu.id = u.id
WHERE u.email = 'superadmin@test.nl'
GROUP BY u.email, u.id, s.id, cpu.id;
