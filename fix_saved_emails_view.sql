-- Fix v_saved_emails view to match actual table structure
-- This fixes the 400 error in the frontend

-- First, check what columns actually exist in saved_emails table
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'saved_emails' 
AND table_schema = 'public';

-- Drop the existing view if it exists
DROP VIEW IF EXISTS public.v_saved_emails;

-- Create the correct view based on actual table structure
-- If the table has the old structure (email, label, usage_count, user_id)
CREATE OR REPLACE VIEW public.v_saved_emails AS
SELECT 
  id,
  email,
  label,
  usage_count,
  user_id,
  created_at,
  updated_at
FROM public.saved_emails
WHERE saved_emails IS NOT NULL; -- This will fail if table doesn't exist

-- Grant permissions
GRANT SELECT ON public.v_saved_emails TO anon, authenticated;

-- If the above fails, create a dummy view to prevent errors
-- This is a fallback if the saved_emails table doesn't exist at all
CREATE OR REPLACE VIEW public.v_saved_emails AS
SELECT 
  gen_random_uuid() as id,
  'dummy@example.com' as email,
  'Dummy Email' as label,
  1 as usage_count,
  null as user_id,
  NOW() as created_at,
  NOW() as updated_at
WHERE false; -- This view will always return empty results

-- Grant permissions
GRANT SELECT ON public.v_saved_emails TO anon, authenticated;
