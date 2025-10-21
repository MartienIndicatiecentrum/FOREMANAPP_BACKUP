-- Check current user roles and fix FOREMAN access
-- Run this in Supabase SQL Editor

-- 1) Check what roles the current user has
SELECT 
  ur.user_id,
  ur.role,
  p.email,
  p.full_name
FROM public.user_roles ur
JOIN public.profiles p ON ur.user_id = p.id
WHERE p.email = 'martienstrik1975@gmail.com';  -- Replace with your email

-- 2) If you have both OFFICE and FOREMAN roles, remove OFFICE to prioritize FOREMAN
-- (Uncomment the line below if you want to remove OFFICE role)
-- DELETE FROM public.user_roles 
-- WHERE user_id = (SELECT id FROM public.profiles WHERE email = 'martienstrik1975@gmail.com')
-- AND role = 'OFFICE';

-- 3) Ensure you have FOREMAN role
INSERT INTO public.user_roles (user_id, role)
SELECT p.id, 'FOREMAN'
FROM public.profiles p
WHERE p.email = 'martienstrik1975@gmail.com'
AND NOT EXISTS (
  SELECT 1 FROM public.user_roles ur 
  WHERE ur.user_id = p.id AND ur.role = 'FOREMAN'
);

-- 4) Verify the final roles
SELECT 
  ur.user_id,
  ur.role,
  p.email,
  p.full_name
FROM public.user_roles ur
JOIN public.profiles p ON ur.user_id = p.id
WHERE p.email = 'martienstrik1975@gmail.com';
