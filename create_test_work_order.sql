-- Test SQL om een opdrachtbon aan te maken voor email testing
-- Gebruik bestaande data uit de database

-- Maak een test opdrachtbon aan met bestaande weekly statement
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
    gen_random_uuid(),
    'WO-2025-TEST',
    'DRAFT',
    '3ab8a807-259f-4e3f-a9a3-0035be4d22e5', -- bestaande approved weekly statement
    '11111111-1111-1111-1111-111111111111', -- Gemeente Amsterdam client
    360.00,
    21.0,
    75.60,
    435.60,
    NOW(),
    NOW()
);

-- Controleer of de opdrachtbon is aangemaakt
SELECT 'Created Work Order:' as info;
SELECT id, work_order_number, status, total_including_btw FROM work_orders WHERE work_order_number = 'WO-2025-TEST';
