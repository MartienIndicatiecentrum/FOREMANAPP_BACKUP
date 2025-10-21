-- Give ADMIN role to existing user
-- This is safer than creating a new user

-- 1) Check if your existing user exists
SELECT 
    u.id,
    u.email,
    u.email_confirmed_at,
    p.full_name,
    ur.role
FROM auth.users u
LEFT JOIN public.profiles p ON u.id = p.id
LEFT JOIN public.user_roles ur ON u.id = ur.user_id
WHERE u.email = 'martienstrik1975@gmail.com';

-- 2) Remove all existing roles and add ADMIN role
DELETE FROM public.user_roles 
WHERE user_id = (SELECT id FROM auth.users WHERE email = 'martienstrik1975@gmail.com');

-- 3) Add ADMIN role
INSERT INTO public.user_roles (user_id, role)
SELECT id, 'ADMIN'
FROM auth.users 
WHERE email = 'martienstrik1975@gmail.com';

-- 4) Verify the result
SELECT 
    u.email,
    p.full_name,
    ur.role,
    'ADMIN rol toegewezen!' as status
FROM auth.users u
LEFT JOIN public.profiles p ON u.id = p.id
LEFT JOIN public.user_roles ur ON u.id = ur.user_id
WHERE u.email = 'martienstrik1975@gmail.com';
