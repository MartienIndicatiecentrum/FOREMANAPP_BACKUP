-- ========================================
-- MIGRATION: Auto-link staff records to auth users
-- Created: 2025-10-10
-- Purpose: Automatically link staff records when users register
-- ========================================

-- ========================================
-- Step 1: Update existing handle_new_user to link staff
-- ========================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  -- Create profile from auth.users metadata
  INSERT INTO public.profiles (id, full_name, email, phone)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'phone', '')
  );

  -- Create default user_role as FOREMAN
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'FOREMAN');

  -- AUTO-LINK: Link to staff record if email matches
  -- This allows existing staff to register and get automatically linked
  UPDATE public.staff
  SET user_id = NEW.id
  WHERE LOWER(email) = LOWER(NEW.email)
    AND user_id IS NULL;

  RETURN NEW;
END;
$$ LANGUAGE 'plpgsql' SECURITY DEFINER;

-- ========================================
-- Step 2: Bulk link all existing staff records to auth users
-- ========================================

-- Link existing staff records to auth users based on email match
UPDATE staff s
SET user_id = u.id
FROM auth.users u
WHERE LOWER(s.email) = LOWER(u.email)
  AND s.user_id IS NULL
  AND s.email IS NOT NULL;

-- ========================================
-- Step 3: Create helper function to manually link staff
-- ========================================

-- Function for admins to manually link staff to users
CREATE OR REPLACE FUNCTION public.link_staff_to_user(
  staff_email TEXT,
  auth_user_email TEXT
)
RETURNS TABLE(success BOOLEAN, message TEXT, staff_id UUID, user_id UUID) AS $$
DECLARE
  v_staff_id UUID;
  v_user_id UUID;
BEGIN
  -- Find staff record
  SELECT id INTO v_staff_id
  FROM staff
  WHERE LOWER(email) = LOWER(staff_email)
  LIMIT 1;

  IF v_staff_id IS NULL THEN
    RETURN QUERY SELECT FALSE, 'Staff record not found', NULL::UUID, NULL::UUID;
    RETURN;
  END IF;

  -- Find auth user
  SELECT id INTO v_user_id
  FROM auth.users
  WHERE LOWER(email) = LOWER(auth_user_email)
  LIMIT 1;

  IF v_user_id IS NULL THEN
    RETURN QUERY SELECT FALSE, 'Auth user not found', v_staff_id, NULL::UUID;
    RETURN;
  END IF;

  -- Link them
  UPDATE staff
  SET user_id = v_user_id
  WHERE id = v_staff_id;

  RETURN QUERY SELECT TRUE, 'Successfully linked', v_staff_id, v_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute to authenticated users (admins can use this)
GRANT EXECUTE ON FUNCTION public.link_staff_to_user TO authenticated;

-- ========================================
-- Step 4: Verification query
-- ========================================

-- Show all staff and their link status
SELECT
  s.id as staff_id,
  s.full_name,
  s.email as staff_email,
  s.active,
  u.email as auth_email,
  u.id as auth_user_id,
  CASE
    WHEN s.user_id IS NOT NULL AND u.id IS NOT NULL THEN '✅ Linked'
    WHEN s.user_id IS NOT NULL AND u.id IS NULL THEN '⚠️ Invalid link (user deleted)'
    WHEN s.email IS NOT NULL THEN '❌ Not linked (can register)'
    ELSE '⚠️ No email (cannot auto-link)'
  END as link_status
FROM staff s
LEFT JOIN auth.users u ON s.user_id = u.id
WHERE s.active = TRUE
ORDER BY link_status, s.full_name;

-- ========================================
-- MIGRATION COMPLETE
-- ========================================
