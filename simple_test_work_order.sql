-- Eenvoudige test opdrachtbon aanmaken
-- Gebruik bestaande data en maak een werkende opdrachtbon

-- Voeg een test opdrachtbon toe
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
    'test-work-order-123',
    'WO-2025-TEST',
    'DRAFT',
    '3ab8a807-259f-4e3f-a9a3-0035be4d22e5',
    '11111111-1111-1111-1111-111111111111',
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
WHERE work_order_number = 'WO-2025-TEST';
