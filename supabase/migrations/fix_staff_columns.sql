-- Fix missing columns in staff table
-- Based on errors: column staff.zzp_company_name does not exist, column functie does not exist

-- Add zzp_company_name column if not exists
ALTER TABLE public.staff
ADD COLUMN IF NOT EXISTS zzp_company_name TEXT;

-- Add functie column if not exists (appears to be a legacy column name)
-- Modern code uses function_id, but keep for backwards compatibility
ALTER TABLE public.staff
ADD COLUMN IF NOT EXISTS functie TEXT;

-- Verify columns exist
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'staff'
AND column_name IN ('zzp_company_name', 'functie', 'active', 'function_id')
ORDER BY column_name;

-- Check which active column name pattern is used across tables
SELECT table_name, column_name
FROM information_schema.columns
WHERE table_name IN ('staff', 'locations', 'machines', 'projects', 'clients')
AND column_name LIKE '%active%'
ORDER BY table_name, column_name;
