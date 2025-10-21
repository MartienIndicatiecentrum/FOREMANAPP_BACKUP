-- ========================================
-- RUN THIS IN SUPABASE STUDIO SQL EDITOR
-- Purpose: Allow authenticated users to create their own profile and role during signup
-- Fixes: "Database error saving new user"
-- ========================================

-- Allow authenticated users to insert their OWN profile during signup
CREATE POLICY IF NOT EXISTS "Authenticated users can insert own profile during signup"
  ON public.profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- Allow authenticated users to insert their OWN role during signup
CREATE POLICY IF NOT EXISTS "Authenticated users can insert own role during signup"
  ON public.user_roles
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Verify the policies were created
SELECT
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd
FROM pg_policies
WHERE tablename IN ('profiles', 'user_roles')
  AND policyname LIKE '%Authenticated users can insert own%'
ORDER BY tablename, policyname;
