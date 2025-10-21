-- Check work orders for client d55e38cc-c789-41a7-8ba2-d215ee8d2f1a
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
ORDER BY created_at DESC;

-- Check if any work orders exist at all
SELECT COUNT(*) as total_work_orders FROM kantoor.work_orders;

-- Check recent work orders regardless of client
SELECT
    id,
    work_order_number,
    status,
    client_id,
    approved_at,
    sent_at,
    created_at
FROM kantoor.work_orders
ORDER BY created_at DESC
LIMIT 5;
