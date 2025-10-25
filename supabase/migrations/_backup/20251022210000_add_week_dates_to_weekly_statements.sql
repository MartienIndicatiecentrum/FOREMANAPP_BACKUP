-- Add week_start and week_end columns to weekly_statements table
-- These columns store the actual date range for the week

ALTER TABLE public.weekly_statements
ADD COLUMN IF NOT EXISTS week_start DATE,
ADD COLUMN IF NOT EXISTS week_end DATE;

-- Create index for date range queries
CREATE INDEX IF NOT EXISTS idx_weekly_statements_week_dates
ON public.weekly_statements(week_start, week_end);

COMMENT ON COLUMN public.weekly_statements.week_start IS 'First day (Monday) of the week';
COMMENT ON COLUMN public.weekly_statements.week_end IS 'Last day (Sunday) of the week';
