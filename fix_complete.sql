-- Fix RLS policies for user registration
CREATE POLICY IF NOT EXISTS "Authenticated users can insert own profile during signup"
  ON public.profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

CREATE POLICY IF NOT EXISTS "Authenticated users can insert own role during signup"
  ON public.user_roles
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Ensure work_orders table has btw_amount column (if missing)
ALTER TABLE kantoor.work_orders 
ADD COLUMN IF NOT EXISTS btw_amount DECIMAL(12,2);

-- Ensure work_orders table has total_including_btw column (if missing)
ALTER TABLE kantoor.work_orders 
ADD COLUMN IF NOT EXISTS total_including_btw DECIMAL(12,2);
