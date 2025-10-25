-- Add invoice-related columns to weekly_statements table
-- These columns are required for employee invoice generation

ALTER TABLE public.weekly_statements
ADD COLUMN IF NOT EXISTS total_staff_costs DECIMAL(10,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS total_machine_costs DECIMAL(10,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS total_costs DECIMAL(10,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS btw_percentage DECIMAL(5,2) DEFAULT 21.00,
ADD COLUMN IF NOT EXISTS btw_amount DECIMAL(10,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS total_including_btw DECIMAL(10,2) DEFAULT 0;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_weekly_statements_status
ON public.weekly_statements(status);

CREATE INDEX IF NOT EXISTS idx_weekly_statements_year_week
ON public.weekly_statements(year, week_number);

-- Add comments
COMMENT ON COLUMN public.weekly_statements.total_staff_costs IS 'Total costs for staff (employees and ZZP)';
COMMENT ON COLUMN public.weekly_statements.total_machine_costs IS 'Total costs for machine usage';
COMMENT ON COLUMN public.weekly_statements.total_costs IS 'Total costs (staff + machines)';
COMMENT ON COLUMN public.weekly_statements.btw_percentage IS 'VAT percentage (default 21%)';
COMMENT ON COLUMN public.weekly_statements.btw_amount IS 'VAT amount in euros';
COMMENT ON COLUMN public.weekly_statements.total_including_btw IS 'Total including VAT';
