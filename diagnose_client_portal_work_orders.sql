-- ========================================
-- DIAGNOSTIC: Client Portal Work Orders Not Showing
-- Created: 2025-10-17
-- Purpose: Diagnose why submitted work orders don't appear in client portal
-- ========================================

-- Test 1: Check if work orders exist with SENT status
SELECT
    'Test 1: Work orders with SENT status' as test_name,
    COUNT(*) as count
FROM kantoor.work_orders
WHERE status = 'SENT';

-- Test 2: Show all SENT work orders with their client info
SELECT
    'Test 2: SENT work orders details' as test_name,
    wo.id,
    wo.work_order_number,
    wo.status,
    wo.client_id,
    c.name as client_name,
    wo.sent_at,
    wo.created_at
FROM kantoor.work_orders wo
LEFT JOIN kantoor.clients c ON c.id = wo.client_id
WHERE wo.status = 'SENT'
ORDER BY wo.created_at DESC;

-- Test 3: Check client_portal_users and their client_access
SELECT
    'Test 3: Client portal users and their access' as test_name,
    cpu.id as portal_user_id,
    cpu.email,
    cpu.full_name,
    cpu.active,
    ca.client_id,
    c.name as client_name,
    ca.can_approve,
    ca.can_reject
FROM kantoor.client_portal_users cpu
LEFT JOIN kantoor.client_access ca ON ca.client_portal_user_id = cpu.id
LEFT JOIN kantoor.clients c ON c.id = ca.client_id
WHERE cpu.active = true
ORDER BY cpu.email, c.name;

-- Test 4: Check if there's a mismatch between work_orders.client_id and client_access
SELECT
    'Test 4: Potential mismatches' as test_name,
    wo.id,
    wo.work_order_number,
    wo.client_id as wo_client_id,
    c.name as client_name,
    CASE
        WHEN EXISTS (
            SELECT 1 FROM kantoor.client_access ca
            WHERE ca.client_id = wo.client_id
        ) THEN 'HAS ACCESS'
        ELSE 'NO ACCESS RECORD'
    END as access_status
FROM kantoor.work_orders wo
LEFT JOIN kantoor.clients c ON c.id = wo.client_id
WHERE wo.status = 'SENT'
ORDER BY wo.created_at DESC;

-- Test 5: Test the RLS view directly
SELECT
    'Test 5: Public work_orders view (as office user)' as test_name,
    COUNT(*) as visible_count
FROM public.work_orders
WHERE status = 'SENT';

-- Test 6: Show which work orders would be visible to each client portal user
SELECT
    'Test 6: Work orders per portal user' as test_name,
    cpu.email as portal_user_email,
    cpu.full_name,
    COUNT(DISTINCT wo.id) as work_order_count,
    STRING_AGG(DISTINCT c.name, ', ') as accessible_clients
FROM kantoor.client_portal_users cpu
JOIN kantoor.client_access ca ON ca.client_portal_user_id = cpu.id
LEFT JOIN kantoor.work_orders wo ON wo.client_id = ca.client_id AND wo.status = 'SENT'
LEFT JOIN kantoor.clients c ON c.id = ca.client_id
WHERE cpu.active = true
GROUP BY cpu.id, cpu.email, cpu.full_name
ORDER BY cpu.email;

-- Test 7: Check for work orders with NULL or missing sent_at
SELECT
    'Test 7: SENT work orders with missing sent_at' as test_name,
    wo.id,
    wo.work_order_number,
    wo.status,
    wo.sent_at,
    wo.created_at
FROM kantoor.work_orders wo
WHERE wo.status = 'SENT' AND wo.sent_at IS NULL
ORDER BY wo.created_at DESC;

-- ========================================
-- RECOMMENDATIONS BASED ON RESULTS
-- ========================================

-- If Test 1 shows 0: No work orders have been sent yet
-- If Test 2 shows work orders but Test 3 shows no client_access: Need to create client_access records
-- If Test 4 shows 'NO ACCESS RECORD': Need to create client_access for those clients
-- If Test 6 shows 0 work_order_count: Client portal users don't have access to the right clients
-- If Test 7 shows records: The sendWorkOrder function needs to set sent_at field
