-- Diagnostic Query: Approved Work Orders Not Showing in Office View
-- Issue: WO-2025-0002 approved but not visible in office view

-- ========================================
-- 1. Check if work order exists in kantoor schema
-- ========================================
SELECT
    'kantoor.work_orders' AS source,
    id,
    work_order_number,
    status,
    approved_at,
    client_id,
    created_at
FROM kantoor.work_orders
WHERE work_order_number = 'WO-2025-0002';

-- ========================================
-- 2. Check admin user and their roles
-- ========================================
SELECT
    'Admin User Info' AS info,
    u.id AS user_id,
    u.email,
    ur.role
FROM auth.users u
LEFT JOIN public.user_roles ur ON ur.user_id = u.id
WHERE u.email = 'martienstrik@hotmail.com'
ORDER BY ur.role;

-- ========================================
-- 3. Check if admin can see work order through view
-- ========================================
-- This needs to be run as the admin user
SELECT
    'public.work_orders view (as admin)' AS source,
    id,
    work_order_number,
    status,
    approved_at,
    client_id
FROM public.work_orders
WHERE work_order_number = 'WO-2025-0002';

-- ========================================
-- 4. Check all approved work orders in underlying table
-- ========================================
SELECT
    'All APPROVED work orders in kantoor schema' AS info,
    work_order_number,
    status,
    approved_at,
    client_id,
    created_at
FROM kantoor.work_orders
WHERE status = 'APPROVED'
ORDER BY created_at DESC;

-- ========================================
-- 5. Check has_role function for admin user
-- ========================================
SELECT
    'Role Check for Admin' AS info,
    public.has_role(
        (SELECT id FROM auth.users WHERE email = 'martienstrik@hotmail.com'),
        'OFFICE'
    ) AS has_office_role,
    public.has_role(
        (SELECT id FROM auth.users WHERE email = 'martienstrik@hotmail.com'),
        'ADMIN'
    ) AS has_admin_role;

-- ========================================
-- 6. Check view definition
-- ========================================
SELECT
    'View Definition' AS info,
    pg_get_viewdef('public.work_orders', true) AS view_definition;

-- ========================================
-- 7. Count work orders by status
-- ========================================
SELECT
    status,
    COUNT(*) AS count
FROM kantoor.work_orders
GROUP BY status
ORDER BY status;
