-- Add missing btw_percentage column to work_orders table
ALTER TABLE public.work_orders 
ADD COLUMN IF NOT EXISTS btw_percentage DECIMAL(5,2) DEFAULT 21.00;

-- Add comment for documentation
COMMENT ON COLUMN public.work_orders.btw_percentage IS 'BTW percentage for this work order (default 21%)';

-- Grant permissions
GRANT SELECT, INSERT, UPDATE ON public.work_orders TO anon;
GRANT SELECT, INSERT, UPDATE ON public.work_orders TO authenticated;
