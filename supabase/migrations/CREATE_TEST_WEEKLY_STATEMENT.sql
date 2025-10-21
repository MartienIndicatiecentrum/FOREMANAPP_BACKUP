-- ========================================
-- CREATE TEST WEEKLY STATEMENT
-- Alleen voor TESTING - maakt een test afrekenstaat aan
-- ========================================

-- STAP 1: Haal een project ID op
-- Kopieer het project ID dat je wilt gebruiken
SELECT
    p.id as project_id,
    p.name as project_name,
    c.name as client_name
FROM public.projects p
LEFT JOIN public.clients c ON p.client_id = c.id
WHERE p.active = true
LIMIT 5;

-- STAP 2: Maak een test weekly statement aan
-- Vervang 'PASTE-PROJECT-ID-HIER' met een project ID uit stap 1
INSERT INTO kantoor.weekly_statements (
    project_id,
    week_number,
    year,
    week_start,
    week_end,
    status,
    total_hours,
    total_staff_costs,
    total_machine_costs,
    total_costs,
    btw_percentage
) VALUES (
    'PASTE-PROJECT-ID-HIER'::uuid,  -- ← Vervang dit met een echte project ID!
    42,                              -- Week nummer
    2025,                            -- Jaar
    '2025-10-13',                    -- Week start (maandag)
    '2025-10-19',                    -- Week end (zondag)
    'DRAFT',                         -- Status
    40.0,                            -- Test: 40 uur
    2000.00,                         -- Test: €2000 personeel
    500.00,                          -- Test: €500 materieel
    2500.00,                         -- Test: €2500 totaal
    21.00                            -- 21% BTW
);

-- STAP 3: Verificatie - check of het is aangemaakt
SELECT
    ws.id,
    ws.project_id,
    p.name as project_name,
    c.name as client_name,
    ws.week_number,
    ws.year,
    ws.status,
    ws.total_costs
FROM kantoor.weekly_statements ws
LEFT JOIN public.projects p ON ws.project_id = p.id
LEFT JOIN public.clients c ON p.client_id = c.id
ORDER BY ws.created_at DESC
LIMIT 1;

-- ========================================
-- VOORBEELD MET CORRECT PROJECT ID:
-- ========================================
-- Als je project ID is: 760bc1b5-6c21-4e11-ac9b-36e08e...

/*
INSERT INTO kantoor.weekly_statements (
    project_id,
    week_number,
    year,
    week_start,
    week_end,
    status,
    total_hours,
    total_staff_costs,
    total_machine_costs,
    total_costs,
    btw_percentage
) VALUES (
    '760bc1b5-6c21-4e11-ac9b-36e08e...'::uuid,  -- Echte ID
    42,
    2025,
    '2025-10-13',
    '2025-10-19',
    'DRAFT',
    40.0,
    2000.00,
    500.00,
    2500.00,
    21.00
);
*/

-- ========================================
-- VERWIJDEREN VAN TEST DATA (indien nodig):
-- ========================================
-- DELETE FROM kantoor.weekly_statements WHERE week_number = 42 AND year = 2025;
