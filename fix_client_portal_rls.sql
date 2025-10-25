-- Fix RLS policies for client portal
-- Execute this in Supabase SQL Editor

-- Fix client_portal_users policy (use 'id' instead of 'user_id')
DROP POLICY IF EXISTS "Users can read own client_portal_user" ON public.client_portal_users;

CREATE POLICY "Users can read own client_portal_user"
ON public.client_portal_users FOR SELECT TO authenticated
USING (id = auth.uid());

-- Add policy for CLIENT users to read their own client_access
DROP POLICY IF EXISTS "CLIENT users can read own client access" ON public.client_access;

CREATE POLICY "CLIENT users can read own client access"
ON public.client_access FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role = 'CLIENT'
  )
  AND user_id = auth.uid()
);

-- Add policy for CLIENT users to read their assigned clients
DROP POLICY IF EXISTS "CLIENT users can read assigned clients" ON public.clients;

CREATE POLICY "CLIENT users can read assigned clients"
ON public.clients FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role = 'CLIENT'
  )
  AND id IN (
    SELECT client_id FROM public.client_access 
    WHERE user_id = auth.uid()
  )
);

-- Verify policies
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual
FROM pg_policies 
WHERE tablename IN ('client_portal_users', 'client_access', 'clients')
ORDER BY tablename, policyname;


