-- Test SQL om een werkende opdrachtbon aan te maken voor email testing
-- Gebruik bestaande data uit de database

-- Eerst controleren welke data beschikbaar is
SELECT 'Available Weekly Statements:' as info;
SELECT id, week_number, year, project_id, status FROM weekly_statements WHERE status = 'APPROVED' LIMIT 3;

SELECT 'Available Clients:' as info;
SELECT id, name, email FROM clients LIMIT 3;

-- Maak een test opdrachtbon aan met bestaande approved weekly statement
INSERT INTO work_orders (
    id,
    work_order_number,
    status,
    weekly_statement_id,
    client_id,
    total_costs,
    btw_percentage,
    btw_amount,
    total_including_btw,
    created_at,
    updated_at
) VALUES (
    'test-email-work-order-123',
    'WO-2025-EMAIL-TEST',
    'APPROVED', -- Direct approved voor email testing
    '3ab8a807-259f-4e3f-a9a3-0035be4d22e5', -- bestaande approved weekly statement
    '11111111-1111-1111-1111-111111111111', -- Gemeente Amsterdam client
    360.00,
    21.0,
    75.60,
    435.60,
    NOW(),
    NOW()
) ON CONFLICT (id) DO UPDATE SET
    work_order_number = EXCLUDED.work_order_number,
    status = EXCLUDED.status,
    total_costs = EXCLUDED.total_costs,
    btw_amount = EXCLUDED.btw_amount,
    total_including_btw = EXCLUDED.total_including_btw,
    updated_at = NOW();

-- Controleer resultaat
SELECT 'Test Work Order Created:' as status;
SELECT id, work_order_number, status, total_including_btw 
FROM work_orders 
WHERE work_order_number = 'WO-2025-EMAIL-TEST';
