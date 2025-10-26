-- Check the specific work order that was just created
SELECT 
  wo.id,
  wo.work_order_number,
  wo.status,
  wo.client_id,
  wo.sent_at,
  wo.expiry_date,
  c.name as client_name,
  c.id as client_uuid
FROM public.work_orders wo
LEFT JOIN public.clients c ON wo.client_id = c.id
WHERE wo.work_order_number = 'WO-2025-0032'
ORDER BY wo.created_at DESC
LIMIT 5;

-- Show which clients the portal user has access to
SELECT 
  'Portal user access' as info,
  uca.client_id,
  c.name as client_name
FROM user_client_access uca
LEFT JOIN public.clients c ON uca.client_id = c.id
WHERE uca.user_id = '2e7781f9-64dd-47aa-bace-451e931066f9';  -- The user from the list

-- Check if there's a mismatch
SELECT 
  wo.id as work_order_id,
  wo.work_order_number,
  wo.client_id as work_order_client_id,
  uca.client_id as user_access_client_id,
  CASE 
    WHEN uca.client_id IS NULL THEN '❌ USER HAS NO ACCESS TO THIS CLIENT'
    ELSE '✅ User has access'
  END as access_status
FROM public.work_orders wo
LEFT JOIN user_client_access uca ON wo.client_id = uca.client_id AND uca.user_id = '2e7781f9-64dd-47aa-bace-451e931066f9'
WHERE wo.work_order_number = 'WO-2025-0032'
ORDER BY wo.created_at DESC
LIMIT 1;

