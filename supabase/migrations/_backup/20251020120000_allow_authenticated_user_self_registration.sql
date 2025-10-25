-- ========================================
-- MIGRATION: Allow Authenticated Users to Self-Register
-- Created: 2025-10-20
-- Purpose: Add RLS policies to allow authenticated users to create their own profile and role
-- Fixes: "Database error saving new user" during client-side registration
-- ========================================

-- ========================================
-- 1. ADD AUTHENTICATED USER POLICIES FOR PROFILES
-- ========================================

-- Allow authenticated users to insert their OWN profile during signup
CREATE POLICY "Authenticated users can insert own profile during signup"
  ON public.profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- ========================================
-- 2. ADD AUTHENTICATED USER POLICIES FOR USER_ROLES
-- ========================================

-- Allow authenticated users to insert their OWN role during signup
CREATE POLICY "Authenticated users can insert own role during signup"
  ON public.user_roles
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- ========================================
-- 3. VERIFICATION
-- ========================================

DO $$
DECLARE
  profile_policy_exists BOOLEAN;
  role_policy_exists BOOLEAN;
BEGIN
  -- Check if profile policy exists
  SELECT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'profiles'
    AND policyname = 'Authenticated users can insert own profile during signup'
  ) INTO profile_policy_exists;

  -- Check if role policy exists
  SELECT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'user_roles'
    AND policyname = 'Authenticated users can insert own role during signup'
  ) INTO role_policy_exists;

  IF NOT profile_policy_exists THEN
    RAISE EXCEPTION 'Profile policy was not created successfully';
  END IF;

  IF NOT role_policy_exists THEN
    RAISE EXCEPTION 'Role policy was not created successfully';
  END IF;

  RAISE NOTICE 'SUCCESS: Authenticated user registration policies created';
  RAISE NOTICE '  - Profiles INSERT policy: ✓';
  RAISE NOTICE '  - User_roles INSERT policy: ✓';
END $$;

-- ========================================
-- MIGRATION COMPLETE
-- ========================================
-- Authenticated users can now create their own profile and role during signup
-- ========================================
