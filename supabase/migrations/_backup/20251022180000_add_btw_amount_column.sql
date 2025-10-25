-- Add missing btw_amount column to work_orders table
ALTER TABLE public.work_orders 
ADD COLUMN IF NOT EXISTS btw_amount DECIMAL(10,2) DEFAULT 0.00;

-- Add comment for documentation
COMMENT ON COLUMN public.work_orders.btw_amount IS 'BTW amount calculated from total_costs and btw_percentage';

-- Grant permissions
GRANT SELECT, INSERT, UPDATE ON public.work_orders TO anon;
GRANT SELECT, INSERT, UPDATE ON public.work_orders TO authenticated;
