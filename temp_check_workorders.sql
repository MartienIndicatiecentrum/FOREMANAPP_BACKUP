-- Check work orders for client
SELECT 
    id, 
    work_order_number, 
    status, 
    client_id,
    approved_at,
    sent_at,
    created_at
FROM kantoor.work_orders 
WHERE client_id = 'd55e38cc-c789-41a7-8ba2-d215ee8d2f1a'
ORDER BY created_at DESC 
LIMIT 10;
