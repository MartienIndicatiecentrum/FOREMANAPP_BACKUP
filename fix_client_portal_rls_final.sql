-- Fix RLS policies for client portal login
-- This will be executed via Supabase CLI

-- First, let's check current policies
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

-- Drop problematic policies
DROP POLICY IF EXISTS "Users can read own client_portal_user" ON public.client_portal_users;
DROP POLICY IF EXISTS "Admin can read client_portal_users" ON public.client_portal_users;
DROP POLICY IF EXISTS "Admin can read client_access" ON public.client_access;
DROP POLICY IF EXISTS "Admin can read clients" ON public.clients;

-- Create simple, working policies for CLIENT users
CREATE POLICY "CLIENT users can read own portal data"
ON public.client_portal_users FOR SELECT TO authenticated
USING (
  id = auth.uid() 
  AND EXISTS (
    SELECT 1 FROM public.user_roles 
    WHERE user_roles.user_id = auth.uid() 
    AND user_roles.role = 'CLIENT'
  )
);

CREATE POLICY "CLIENT users can read own access"
ON public.client_access FOR SELECT TO authenticated
USING (
  user_id = auth.uid()
  AND EXISTS (
    SELECT 1 FROM public.user_roles 
    WHERE user_roles.user_id = auth.uid() 
    AND user_roles.role = 'CLIENT'
  )
);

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

-- Verify the new policies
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


