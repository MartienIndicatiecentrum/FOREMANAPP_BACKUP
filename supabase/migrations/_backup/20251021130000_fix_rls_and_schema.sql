-- ========================================
-- MIGRATION: Fix RLS Policies and Work Orders Schema
-- Created: 2025-10-21
-- Purpose: Fix user registration and work order generation issues
-- ========================================

-- Fix RLS policies for user registration
CREATE POLICY IF NOT EXISTS "Authenticated users can insert own profile during signup"
  ON public.profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

CREATE POLICY IF NOT EXISTS "Authenticated users can insert own role during signup"
  ON public.user_roles
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Ensure work_orders table has required columns
ALTER TABLE kantoor.work_orders 
ADD COLUMN IF NOT EXISTS btw_amount DECIMAL(12,2);

ALTER TABLE kantoor.work_orders 
ADD COLUMN IF NOT EXISTS total_including_btw DECIMAL(12,2);

-- Verify policies were created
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
