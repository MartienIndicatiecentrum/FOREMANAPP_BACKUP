-- ========================================
-- MIGRATION: Fix get_my_staff_id function
-- Created: 2025-10-11
-- Purpose: Ensure get_my_staff_id works correctly with proper security context
-- ========================================

-- Drop existing function
DROP FUNCTION IF EXISTS public.get_my_staff_id() CASCADE;

-- Recreate function with improved error handling and security
CREATE OR REPLACE FUNCTION public.get_my_staff_id()
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  current_user_id uuid;
  result_staff_id uuid;
BEGIN
  -- Get current authenticated user ID from auth.uid()
  current_user_id := auth.uid();
  
  -- If no user is authenticated, return NULL
  IF current_user_id IS NULL THEN
    RAISE NOTICE 'No authenticated user found';
    RETURN NULL;
  END IF;
  
  -- Find active staff record linked to this user
  SELECT s.id INTO result_staff_id
  FROM public.staff s
  WHERE s.user_id = current_user_id
    AND s.active = TRUE
  LIMIT 1;
  
  -- Return the staff_id (will be NULL if not found)
  RETURN result_staff_id;
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION public.get_my_staff_id() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_my_staff_id() TO service_role;

-- Add helpful comment
COMMENT ON FUNCTION public.get_my_staff_id() IS 'Returns the staff.id for the currently authenticated user';

-- Verify the function exists and is accessible
SELECT 
  p.proname as function_name,
  pg_get_function_identity_arguments(p.oid) as arguments,
  pg_get_functiondef(p.oid) as definition
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE n.nspname = 'public'
  AND p.proname = 'get_my_staff_id';
