-- ========================================
-- MIGRATION: Fix RLS Policies for User Registration
-- Created: 2025-10-21
-- Purpose: Allow authenticated users to create their own profile and role during signup
-- Fixes: "Database error saving new user" and "btw_amount" column issues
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

-- Ensure work_orders table has btw_amount column (if missing)
ALTER TABLE kantoor.work_orders 
ADD COLUMN IF NOT EXISTS btw_amount DECIMAL(12,2);

-- Ensure work_orders table has total_including_btw column (if missing)
ALTER TABLE kantoor.work_orders 
ADD COLUMN IF NOT EXISTS total_including_btw DECIMAL(12,2);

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
