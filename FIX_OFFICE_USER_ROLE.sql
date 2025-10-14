-- ========================================
-- FIX: Assign OFFICE role to users
-- ========================================
-- This script checks user roles and assigns the OFFICE role
-- to users who need access to the Office portal
-- ========================================

-- ========================================
-- STEP 1: Check current state
-- ========================================

-- View all profiles
SELECT
    id,
    full_name,
    email,
    created_at
FROM profiles
ORDER BY created_at DESC;

-- View all user roles
SELECT
    ur.user_id,
    p.full_name,
    p.email,
    ur.role,
    ur.created_at
FROM user_roles ur
LEFT JOIN profiles p ON p.id = ur.user_id
ORDER BY ur.created_at DESC;

-- ========================================
-- STEP 2: Identify office users without roles
-- ========================================

SELECT
    p.id,
    p.full_name,
    p.email,
    CASE
        WHEN ur.role IS NULL THEN '⚠️ NO ROLE'
        ELSE ur.role::text
    END as current_role
FROM profiles p
LEFT JOIN user_roles ur ON ur.user_id = p.id
ORDER BY p.created_at DESC;

-- ========================================
-- STEP 3: Assign OFFICE role
-- ========================================
-- Replace [USER_EMAIL] with the actual email address
-- Or uncomment one of the options below

-- OPTION 1: Assign OFFICE role by email
-- INSERT INTO user_roles (user_id, role)
-- SELECT id, 'OFFICE'::app_role
-- FROM profiles
-- WHERE email = '[USER_EMAIL]'
-- ON CONFLICT (user_id, role) DO NOTHING;

-- OPTION 2: Assign OFFICE role by user_id
-- INSERT INTO user_roles (user_id, role)
-- VALUES ('[USER_ID]', 'OFFICE'::app_role)
-- ON CONFLICT (user_id, role) DO NOTHING;

-- OPTION 3: Assign OFFICE role to ALL users (use with caution!)
-- INSERT INTO user_roles (user_id, role)
-- SELECT id, 'OFFICE'::app_role
-- FROM profiles
-- ON CONFLICT (user_id, role) DO NOTHING;

-- OPTION 4: Assign both ADMIN and OFFICE roles to a specific user
-- INSERT INTO user_roles (user_id, role)
-- SELECT id, unnest(ARRAY['ADMIN'::app_role, 'OFFICE'::app_role])
-- FROM profiles
-- WHERE email = '[USER_EMAIL]'
-- ON CONFLICT (user_id, role) DO NOTHING;

-- ========================================
-- STEP 4: Verify the fix
-- ========================================

-- Check roles again
SELECT
    p.id,
    p.full_name,
    p.email,
    ur.role,
    ur.created_at as role_assigned_at
FROM profiles p
LEFT JOIN user_roles ur ON ur.user_id = p.id
ORDER BY p.email;

-- Test has_role function
-- Replace [USER_ID] with actual user ID
-- SELECT public.has_role('[USER_ID]', 'OFFICE'::app_role) as has_office_role;
-- SELECT public.has_role('[USER_ID]', 'ADMIN'::app_role) as has_admin_role;

-- ========================================
-- DONE!
-- ========================================
-- After running the appropriate INSERT statement above:
-- 1. Refresh the Office portal page
-- 2. The dagstaten should now load correctly
-- 3. If still not working, check browser console for errors
-- ========================================
