-- Add missing expiry_date column to work_orders table
ALTER TABLE public.work_orders 
ADD COLUMN IF NOT EXISTS expiry_date DATE;

-- Add comment for documentation
COMMENT ON COLUMN public.work_orders.expiry_date IS 'Expiry date for the work order';

-- Grant permissions
GRANT SELECT, INSERT, UPDATE ON public.work_orders TO anon;
GRANT SELECT, INSERT, UPDATE ON public.work_orders TO authenticated;
