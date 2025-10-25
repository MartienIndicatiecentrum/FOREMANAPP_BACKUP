-- Verify test user exists
SELECT
    'Auth Users:' as check_type,
    id,
    email,
    email_confirmed_at IS NOT NULL as email_confirmed
FROM auth.users;

-- Verify profiles
SELECT
    'Profiles:' as check_type,
    id,
    full_name
FROM public.profiles;

-- Verify user roles
SELECT
    'User Roles:' as check_type,
    user_id,
    role
FROM public.user_roles;

-- Verify staff data
SELECT
    'Staff:' as check_type,
    COUNT(*) as total_staff,
    COUNT(*) FILTER (WHERE is_active = true) as active_staff
FROM public.staff;

-- Verify other master data
SELECT 'Functions:' as check_type, COUNT(*) as count FROM public.functions
UNION ALL
SELECT 'Machines:', COUNT(*) FROM public.machines
UNION ALL
SELECT 'Clients:', COUNT(*) FROM public.clients
UNION ALL
SELECT 'Projects:', COUNT(*) FROM public.projects
UNION ALL
SELECT 'Locations:', COUNT(*) FROM public.locations;
