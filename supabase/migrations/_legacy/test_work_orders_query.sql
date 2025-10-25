-- Test query to diagnose work orders loading issue
-- Run this in Supabase SQL Editor to check view accessibility

-- Test 1: Check if view exists and has data
SELECT COUNT(*) as total_work_orders FROM public.work_orders;

-- Test 2: Simple select without joins
SELECT id, work_order_number, status
FROM public.work_orders
LIMIT 5;

-- Test 3: Full query that WorkOrderManagement uses
SELECT
  wo.id,
  wo.work_order_number,
  wo.status,
  wo.weekly_statement_id,
  wo.project_id,
  wo.client_id,
  wo.total_costs,
  wo.btw_percentage,
  wo.btw_amount,
  wo.total_including_btw,
  wo.sent_at,
  wo.expiry_date,
  wo.approved_at,
  wo.rejected_at,
  wo.rejection_reason,
  wo.created_at
FROM public.work_orders wo
ORDER BY wo.created_at DESC
LIMIT 5;

-- Test 4: Check if nested relations work
SELECT
  wo.id,
  wo.work_order_number,
  wo.status
FROM public.work_orders wo
LIMIT 1;

-- Test 5: Check current user role
SELECT
  auth.uid() as user_id,
  public.has_role(auth.uid(), 'OFFICE') as is_office,
  public.has_role(auth.uid(), 'ADMIN') as is_admin;
