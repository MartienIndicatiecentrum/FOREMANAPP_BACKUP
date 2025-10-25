-- Check authentication and staff relationships
-- This script will help diagnose the foreign key constraint issue

-- 1. Check current authenticated user
SELECT 
    au.id as user_id,
    au.email,
    au.created_at,
    p.full_name,
    p.staff_id
FROM auth.users au
LEFT JOIN profiles p ON au.id = p.id
WHERE au.email = 'admin@voormanapp.demo';

-- 2. Check staff table for the admin user
SELECT 
    s.id as staff_id,
    s.name,
    s.email,
    s.user_id,
    s.is_active
FROM staff s
WHERE s.email = 'admin@voormanapp.demo' OR s.user_id = (
    SELECT id FROM auth.users WHERE email = 'admin@voormanapp.demo'
);

-- 3. Check user roles
SELECT 
    ur.user_id,
    ur.role,
    ur.created_at
FROM user_roles ur
WHERE ur.user_id = (
    SELECT id FROM auth.users WHERE email = 'admin@voormanapp.demo'
);

-- 4. Check timesheets table structure and constraints
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'timesheets' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- 5. Check foreign key constraints on timesheets
SELECT 
    tc.constraint_name,
    tc.table_name,
    kcu.column_name,
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints AS tc 
JOIN information_schema.key_column_usage AS kcu
    ON tc.constraint_name = kcu.constraint_name
    AND tc.table_schema = kcu.table_schema
JOIN information_schema.constraint_column_usage AS ccu
    ON ccu.constraint_name = tc.constraint_name
    AND ccu.table_schema = tc.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY' 
AND tc.table_name = 'timesheets';

-- 6. Check if there are any existing timesheets
SELECT 
    id,
    foreman_id,
    status,
    created_at
FROM timesheets 
ORDER BY created_at DESC 
LIMIT 5;
