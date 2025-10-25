-- Add approved_at column to weekly_statements table
-- This column stores the timestamp when a weekly statement was approved

ALTER TABLE public.weekly_statements
ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ;

-- Create index for performance on approved statements
CREATE INDEX IF NOT EXISTS idx_weekly_statements_approved_at
ON public.weekly_statements(approved_at) WHERE approved_at IS NOT NULL;

-- Add comment
COMMENT ON COLUMN public.weekly_statements.approved_at IS 'Timestamp when the weekly statement was approved';
