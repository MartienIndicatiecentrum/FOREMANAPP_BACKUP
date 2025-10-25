-- ========================================
-- DEBUG: Office Work Orders Loading Issue
-- Created: 2025-10-17
-- Purpose: Debug why work orders query times out in Office interface
-- ========================================

-- Test 1: Check current user and roles
SELECT
    'Test 1: Current user and roles' as test_name,
    auth.uid() as user_id,
    auth.email() as email,
    public.has_role(auth.uid(), 'OFFICE') as has_office_role,
    public.has_role(auth.uid(), 'ADMIN') as has_admin_role;

-- Test 2: Can we see work_orders directly from kantoor schema?
SELECT
    'Test 2: Direct access to kantoor.work_orders' as test_name,
    COUNT(*) as total_work_orders
FROM kantoor.work_orders;

-- Test 3: Can we see work_orders through public view?
SELECT
    'Test 3: Access via public.work_orders view' as test_name,
    COUNT(*) as visible_work_orders
FROM public.work_orders;

-- Test 4: Simple select from public view
SELECT
    'Test 4: Basic fields from public.work_orders' as test_name,
    id,
    work_order_number,
    status,
    weekly_statement_id,
    project_id,
    client_id
FROM public.work_orders
ORDER BY created_at DESC
LIMIT 5;

-- Test 5: Check if weekly_statements view is accessible
SELECT
    'Test 5: Weekly statements view access' as test_name,
    COUNT(*) as visible_statements
FROM public.weekly_statements;

-- Test 6: Check if projects table is accessible
SELECT
    'Test 6: Projects table access' as test_name,
    COUNT(*) as visible_projects
FROM public.projects;

-- Test 7: Check if clients table is accessible
SELECT
    'Test 7: Clients table access' as test_name,
    COUNT(*) as visible_clients
FROM kantoor.clients;

-- Test 8: Try the exact query that WorkOrderManagement uses (simplified)
SELECT
    'Test 8: Simplified WorkOrderManagement query' as test_name,
    wo.id,
    wo.work_order_number,
    wo.status
FROM public.work_orders wo
ORDER BY wo.created_at DESC
LIMIT 5;

-- Test 9: Try with weekly_statements join
SELECT
    'Test 9: With weekly_statements join' as test_name,
    wo.id,
    wo.work_order_number,
    wo.status,
    ws.week_number,
    ws.year
FROM public.work_orders wo
INNER JOIN public.weekly_statements ws ON ws.id = wo.weekly_statement_id
LIMIT 5;

-- Test 10: Full query with all joins (like WorkOrderManagement)
SELECT
    'Test 10: Full query with all joins' as test_name,
    wo.id,
    wo.work_order_number,
    wo.status,
    ws.week_number,
    ws.year
FROM public.work_orders wo
INNER JOIN public.weekly_statements ws ON ws.id = wo.weekly_statement_id
INNER JOIN public.projects p ON p.id = wo.project_id
INNER JOIN kantoor.clients c ON c.id = wo.client_id
LIMIT 5;

-- Test 11: Check for NULL foreign keys that would break INNER JOIN
SELECT
    'Test 11: Work orders with NULL foreign keys' as test_name,
    wo.id,
    wo.work_order_number,
    wo.weekly_statement_id,
    wo.project_id,
    wo.client_id,
    CASE WHEN wo.weekly_statement_id IS NULL THEN 'Missing weekly_statement_id' ELSE 'OK' END as ws_check,
    CASE WHEN wo.project_id IS NULL THEN 'Missing project_id' ELSE 'OK' END as project_check,
    CASE WHEN wo.client_id IS NULL THEN 'Missing client_id' ELSE 'OK' END as client_check
FROM kantoor.work_orders wo
WHERE wo.weekly_statement_id IS NULL
   OR wo.project_id IS NULL
   OR wo.client_id IS NULL;

-- Test 12: Check if referenced records exist
SELECT
    'Test 12: Check foreign key integrity' as test_name,
    wo.id as work_order_id,
    wo.work_order_number,
    wo.weekly_statement_id,
    wo.project_id,
    wo.client_id,
    CASE WHEN EXISTS(SELECT 1 FROM kantoor.weekly_statements WHERE id = wo.weekly_statement_id)
         THEN 'EXISTS' ELSE 'MISSING' END as ws_exists,
    CASE WHEN EXISTS(SELECT 1 FROM public.projects WHERE id = wo.project_id)
         THEN 'EXISTS' ELSE 'MISSING' END as project_exists,
    CASE WHEN EXISTS(SELECT 1 FROM kantoor.clients WHERE id = wo.client_id)
         THEN 'EXISTS' ELSE 'MISSING' END as client_exists
FROM kantoor.work_orders wo;

-- ========================================
-- EXPECTED RESULTS & RECOMMENDATIONS
-- ========================================

-- If Test 1 shows false for both roles: User doesn't have office/admin role
-- If Test 2 works but Test 3 fails: RLS policy issue on public.work_orders view
-- If Test 4-7 fail: View or table permissions issue
-- If Test 8 works but Test 9-10 fail: Problem with joins or weekly_statements view
-- If Test 11 shows NULL values: Data integrity issue causing INNER JOIN to fail
-- If Test 12 shows MISSING: Foreign key references non-existent records
