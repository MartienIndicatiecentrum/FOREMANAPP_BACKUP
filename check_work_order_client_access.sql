-- Check if the work order has a client_id
SELECT 
  wo.id,
  wo.work_order_number,
  wo.status,
  wo.client_id,
  wo.sent_at,
  c.name as client_name
FROM public.work_orders wo
LEFT JOIN public.clients c ON wo.client_id = c.id
WHERE wo.id = 'e518ed4d-1cbe-41d7-9f82-3712e1632239';

-- Check if there's any user_client_access for any client
SELECT 
  uca.id,
  uca.user_id,
  uca.client_id,
  uca.can_approve,
  uca.can_reject,
  uca.can_view_history,
  c.name as client_name
FROM user_client_access uca
LEFT JOIN public.clients c ON uca.client_id = c.id;

-- Check if there's a client portal user
SELECT 
  cpu.id,
  cpu.email,
  cpu.full_name,
  cpu.active
FROM client_portal_users cpu;

