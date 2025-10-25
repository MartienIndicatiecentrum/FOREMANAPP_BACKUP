-- ========================================
-- MIGRATION: Create auth.users trigger for new user registration
-- Created: 2025-10-11
-- Purpose: Auto-create profile, user_role, and link staff on registration
-- ========================================

-- Drop existing function if it exists
DROP FUNCTION IF EXISTS public.handle_new_user() CASCADE;

-- Create the handler function
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_staff_id uuid;
BEGIN
  -- Log the attempt
  RAISE NOTICE 'Creating profile for user: % (%)', NEW.id, NEW.email;

  -- Step 1: Create profile
  INSERT INTO public.profiles (id, full_name, email, phone)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'phone', '')
  )
  ON CONFLICT (id) DO UPDATE
  SET
    full_name = COALESCE(NEW.raw_user_meta_data->>'full_name', profiles.full_name),
    email = NEW.email,
    phone = COALESCE(NEW.raw_user_meta_data->>'phone', profiles.phone);

  RAISE NOTICE 'Profile created/updated for user: %', NEW.id;

  -- Step 2: Create default user_role as FOREMAN
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'FOREMAN')
  ON CONFLICT (user_id, role) DO NOTHING;

  RAISE NOTICE 'User role created for user: %', NEW.id;

  -- Step 3: Try to auto-link to staff record if email matches
  UPDATE public.staff
  SET user_id = NEW.id
  WHERE LOWER(email) = LOWER(NEW.email)
    AND user_id IS NULL
    AND active = TRUE
  RETURNING id INTO v_staff_id;

  IF v_staff_id IS NOT NULL THEN
    RAISE NOTICE 'Auto-linked staff record % to user %', v_staff_id, NEW.id;
  ELSE
    RAISE NOTICE 'No staff record found for email: %', NEW.email;
  END IF;

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  -- Log error but don't fail the registration
  RAISE WARNING 'Error in handle_new_user for %: %', NEW.email, SQLERRM;
  RETURN NEW;
END;
$$;

-- Create the trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Grant execute permission
GRANT EXECUTE ON FUNCTION public.handle_new_user() TO postgres, anon, authenticated, service_role;

-- Add helpful comment
COMMENT ON FUNCTION public.handle_new_user() IS 'Auto-creates profile, user_role, and links staff record when new user registers';

-- Verify the trigger was created
SELECT
  trigger_name,
  event_manipulation,
  action_timing,
  event_object_schema,
  event_object_table
FROM information_schema.triggers
WHERE trigger_name = 'on_auth_user_created';
