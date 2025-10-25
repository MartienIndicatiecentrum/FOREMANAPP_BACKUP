-- Add missing columns to work_orders table
ALTER TABLE public.work_orders 
ADD COLUMN IF NOT EXISTS timesheet_id UUID REFERENCES public.timesheets(id),
ADD COLUMN IF NOT EXISTS total_costs DECIMAL(10,2) DEFAULT 0.00,
ADD COLUMN IF NOT EXISTS total_hours DECIMAL(5,2) DEFAULT 0.00;

-- Add comments for documentation
COMMENT ON COLUMN public.work_orders.timesheet_id IS 'Reference to the timesheet that generated this work order';
COMMENT ON COLUMN public.work_orders.total_costs IS 'Total costs for this work order';
COMMENT ON COLUMN public.work_orders.total_hours IS 'Total hours for this work order';

-- Update existing work orders with calculated values if they exist
UPDATE public.work_orders 
SET total_hours = (
    SELECT COALESCE(SUM(te.regular_hours + COALESCE(te.overtime_hours, 0)), 0)
    FROM public.timesheet_entries te
    WHERE te.timesheet_id = work_orders.timesheet_id
)
WHERE timesheet_id IS NOT NULL;

-- Grant permissions
GRANT SELECT, INSERT, UPDATE ON public.work_orders TO anon;
GRANT SELECT, INSERT, UPDATE ON public.work_orders TO authenticated;
