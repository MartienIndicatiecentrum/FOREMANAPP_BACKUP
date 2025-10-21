-- Step 1: Add missing columns to existing tables
-- Run this first

-- 1) staff.full_name expected by frontend joins
ALTER TABLE public.staff ADD COLUMN IF NOT EXISTS full_name TEXT;
UPDATE public.staff SET full_name = COALESCE(full_name, name);

-- 2) functions.label expected; current column is name  
ALTER TABLE public.functions ADD COLUMN IF NOT EXISTS label TEXT;
UPDATE public.functions SET label = COALESCE(label, name);

-- 3) locations.active expected; current column is is_active
ALTER TABLE public.locations ADD COLUMN IF NOT EXISTS active BOOLEAN;
UPDATE public.locations SET active = COALESCE(active, is_active, true);
