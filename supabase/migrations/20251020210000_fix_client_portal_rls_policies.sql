-- ========================================
-- FIX CLIENT PORTAL RLS POLICIES
-- Created: 2025-10-20
-- Purpose: Add missing RLS policies for client portal self-registration
-- ========================================

-- Add policy to allow authenticated users to insert their own client_portal_users record during signup
CREATE POLICY "Authenticated users can insert own client_portal_users during signup"
  ON public.client_portal_users
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- Add policy to allow authenticated users to update their own client_portal_users record
CREATE POLICY "Users can update own client_portal_users"
  ON public.client_portal_users
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Service role can do anything (for admin operations)
CREATE POLICY "Service role full access to client_portal_users"
  ON public.client_portal_users
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- ========================================
-- MIGRATION COMPLETE
-- ========================================
