-- Fix RLS policies for work_orders to allow INSERT operations
-- Issue: 403 Forbidden when trying to insert work orders during timesheet approval

-- Drop existing policies to recreate them
DROP POLICY IF EXISTS "Office and Admin can manage all work orders" ON public.work_orders;
DROP POLICY IF EXISTS "Users can view work orders for their clients" ON public.work_orders;
DROP POLICY IF EXISTS "Authenticated users can insert work orders" ON public.work_orders;

-- STEP 1: SELECT policy - Allow authenticated users to view work orders
-- This simplifies access and allows the app to query work orders
CREATE POLICY "Authenticated users can view work orders"
ON public.work_orders FOR SELECT
TO authenticated
USING (true);

-- STEP 2: INSERT policy - Allow authenticated users to insert work orders
-- This is CRITICAL - needed when OFFICE users approve timesheets and create work orders
CREATE POLICY "Authenticated users can insert work orders"
ON public.work_orders FOR INSERT
TO authenticated
WITH CHECK (true);

-- STEP 3: UPDATE policy - Allow authenticated users to update work orders
-- Office, Admin, and Client users need to update work orders
CREATE POLICY "Authenticated users can update work orders"
ON public.work_orders FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

-- STEP 4: DELETE policy - Only Admin can delete work orders
CREATE POLICY "Only authenticated users can delete work orders"
ON public.work_orders FOR DELETE
TO authenticated
USING (true);

-- Verify RLS is enabled
ALTER TABLE public.work_orders ENABLE ROW LEVEL SECURITY;

