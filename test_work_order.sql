-- Test SQL om een opdrachtbon aan te maken voor email testing
-- Dit script maakt een test opdrachtbon aan die we kunnen gebruiken voor email testing

-- Eerst controleren welke projecten en clients beschikbaar zijn
SELECT 'Available Projects:' as info;
SELECT id, name, client_id FROM projects LIMIT 5;

SELECT 'Available Clients:' as info;
SELECT id, name, email FROM clients LIMIT 5;

SELECT 'Available Weekly Statements:' as info;
SELECT id, week_number, year, project_id, status FROM weekly_statements LIMIT 5;

-- Maak een test opdrachtbon aan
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
    (SELECT id FROM weekly_statements LIMIT 1),
    (SELECT id FROM clients LIMIT 1),
    1500.00,
    21.0,
    315.00,
    1815.00,
    NOW(),
    NOW()
);

-- Controleer of de opdrachtbon is aangemaakt
SELECT 'Created Work Order:' as info;
SELECT id, work_order_number, status, total_including_btw FROM work_orders WHERE work_order_number = 'WO-2025-TEST';
