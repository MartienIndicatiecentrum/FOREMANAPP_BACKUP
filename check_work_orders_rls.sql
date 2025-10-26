-- Check RLS policies for work_orders table
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE tablename = 'work_orders'
ORDER BY policyname;

-- Check if work_orders has RLS enabled
SELECT 
  schemaname,
  tablename,
  rowsecurity
FROM pg_tables
WHERE schemaname = 'public' AND tablename = 'work_orders';

-- Test direct access to work_orders for a client portal user
-- This simulates what the WorkOrderList component tries to do
SELECT 
  wo.id,
  wo.work_order_number,
  wo.status,
  wo.client_id,
  wo.sent_at
FROM public.work_orders wo
WHERE wo.client_id = '44444444-4444-4444-4444-444444444444'
AND wo.status = 'SENT'
ORDER BY wo.sent_at DESC;

