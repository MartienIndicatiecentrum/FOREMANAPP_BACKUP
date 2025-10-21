-- Fix RLS policies for clients table
-- This allows FOREMAN, OFFICE, and ADMIN users to interact with clients

-- First check if RLS is enabled
SELECT
  tablename,
  rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
AND tablename = 'clients';

-- Drop existing policies if they exist (to avoid conflicts)
DROP POLICY IF EXISTS "Users can read clients" ON public.clients;
DROP POLICY IF EXISTS "Users can insert clients" ON public.clients;
DROP POLICY IF EXISTS "Office and Admin can update clients" ON public.clients;
DROP POLICY IF EXISTS "Admin can delete clients" ON public.clients;

-- Policy 1: FOREMAN, OFFICE, ADMIN can read all clients
CREATE POLICY "Users can read clients"
ON public.clients
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role IN ('FOREMAN', 'OFFICE', 'ADMIN')
  )
);

-- Policy 2: FOREMAN, OFFICE, ADMIN can insert new clients
CREATE POLICY "Users can insert clients"
ON public.clients
FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role IN ('FOREMAN', 'OFFICE', 'ADMIN')
  )
);

-- Policy 3: OFFICE, ADMIN can update clients
CREATE POLICY "Office and Admin can update clients"
ON public.clients
FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role IN ('OFFICE', 'ADMIN')
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role IN ('OFFICE', 'ADMIN')
  )
);

-- Policy 4: ADMIN can delete clients
CREATE POLICY "Admin can delete clients"
ON public.clients
FOR DELETE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role = 'ADMIN'
  )
);

-- Verify policies were created
SELECT
  policyname,
  cmd,
  roles,
  permissive
FROM pg_policies
WHERE tablename = 'clients'
ORDER BY policyname;
