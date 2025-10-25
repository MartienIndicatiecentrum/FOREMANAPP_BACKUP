-- Add missing total_including_btw column to work_orders table
ALTER TABLE public.work_orders 
ADD COLUMN IF NOT EXISTS total_including_btw DECIMAL(10,2) DEFAULT 0.00;

-- Add comment for documentation
COMMENT ON COLUMN public.work_orders.total_including_btw IS 'Total amount including BTW (total_costs + btw_amount)';

-- Grant permissions
GRANT SELECT, INSERT, UPDATE ON public.work_orders TO anon;
GRANT SELECT, INSERT, UPDATE ON public.work_orders TO authenticated;
