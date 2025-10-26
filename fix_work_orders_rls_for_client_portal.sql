-- Fix RLS policies for work_orders to allow CLIENT users to view their work orders
-- Based on client access permissions

-- First, check current policies
SELECT 'Current policies:' as info;
SELECT * FROM pg_policies WHERE tablename = 'work_orders';

-- Drop existing policies if they exist (we'll recreate them)
DROP POLICY IF EXISTS "Users can view their own work orders" ON public.work_orders;
DROP POLICY IF EXISTS "Office and Admin can manage all work orders" ON public.work_orders;
DROP POLICY IF EXISTS "Allow all operations" ON public.work_orders;

-- Create a policy for CLIENT users to view work orders for their clients
-- A user with CLIENT role can view work orders for clients they have access to
CREATE POLICY "Users can view work orders for their clients"
ON public.work_orders FOR SELECT
TO authenticated
USING (
  -- Office and Admin can see all
  EXISTS (
    SELECT 1 
    FROM public.user_roles ur 
    WHERE ur.user_id = auth.uid() 
    AND ur.role IN ('OFFICE', 'ADMIN')
  )
  OR
  -- CLIENT users can see work orders for clients they have access to
  EXISTS (
    SELECT 1
    FROM public.user_roles ur
    JOIN user_client_access uca ON ur.user_id = uca.user_id
    WHERE ur.user_id = auth.uid()
    AND ur.role = 'CLIENT'
    AND uca.client_id = work_orders.client_id
  )
  OR
  -- FOREMAN can see work orders (for future use)
  EXISTS (
    SELECT 1 
    FROM public.user_roles ur 
    WHERE ur.user_id = auth.uid() 
    AND ur.role = 'FOREMAN'
  )
);

-- Office and Admin can manage all work orders
CREATE POLICY "Office and Admin can manage all work orders"
ON public.work_orders FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 
    FROM public.user_roles ur 
    WHERE ur.user_id = auth.uid() 
    AND ur.role IN ('OFFICE', 'ADMIN')
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 
    FROM public.user_roles ur 
    WHERE ur.user_id = auth.uid() 
    AND ur.role IN ('OFFICE', 'ADMIN')
  )
);

-- Verify RLS is enabled
ALTER TABLE public.work_orders ENABLE ROW LEVEL SECURITY;

-- Show the new policies
SELECT 'New policies:' as info;
SELECT * FROM pg_policies WHERE tablename = 'work_orders';

-- Test query to see if it works
SELECT 'Testing query as CLIENT user:' as info;
-- This would be run with the client portal user's session
SELECT 
  wo.id,
  wo.work_order_number,
  wo.status,
  wo.client_id,
  c.name as client_name
FROM public.work_orders wo
LEFT JOIN public.clients c ON wo.client_id = c.id
WHERE wo.status = 'SENT';

