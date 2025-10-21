-- Step 2: Create the v_saved_emails view
-- Run this second

-- First check what columns exist in saved_emails table
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'saved_emails' 
AND table_schema = 'public';

-- Then create the view with correct columns
CREATE OR REPLACE VIEW public.v_saved_emails AS
SELECT 
  id,
  template_name,
  subject,
  body,
  is_active,
  created_at,
  updated_at
FROM public.saved_emails;

-- Grant permissions
GRANT SELECT ON public.v_saved_emails TO anon, authenticated;
