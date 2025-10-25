-- Create overtime_hours table (similar to machine_usage)
CREATE TABLE IF NOT EXISTS public.overtime_hours (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    timesheet_id UUID NOT NULL REFERENCES public.timesheets(id) ON DELETE CASCADE,
    overtime_type TEXT NOT NULL CHECK (overtime_type IN ('weekdag', 'zaterdag', 'zondag', 'feestdag')),
    qty_hours NUMERIC(5, 2) DEFAULT 0 CHECK (qty_hours >= 0),
    qty_days NUMERIC(5, 2) DEFAULT 0 CHECK (qty_days >= 0),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add index for faster queries
CREATE INDEX IF NOT EXISTS idx_overtime_hours_timesheet_id ON public.overtime_hours(timesheet_id);

-- Enable RLS
ALTER TABLE public.overtime_hours ENABLE ROW LEVEL SECURITY;

-- RLS Policies (similar to machine_usage policies)

-- Policy: Users can view overtime hours for timesheets they have access to
CREATE POLICY "Users can view overtime hours for accessible timesheets"
    ON public.overtime_hours
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.timesheets t
            WHERE t.id = overtime_hours.timesheet_id
            AND t.foreman_id = public.get_my_staff_id()
        )
    );

-- Policy: Users can insert overtime hours for their own timesheets
CREATE POLICY "Users can insert overtime hours for their timesheets"
    ON public.overtime_hours
    FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.timesheets t
            WHERE t.id = overtime_hours.timesheet_id
            AND t.foreman_id = public.get_my_staff_id()
        )
    );

-- Policy: Users can update overtime hours for their own timesheets
CREATE POLICY "Users can update overtime hours for their timesheets"
    ON public.overtime_hours
    FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM public.timesheets t
            WHERE t.id = overtime_hours.timesheet_id
            AND t.foreman_id = public.get_my_staff_id()
        )
    );

-- Policy: Users can delete overtime hours for their own timesheets
CREATE POLICY "Users can delete overtime hours for their timesheets"
    ON public.overtime_hours
    FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM public.timesheets t
            WHERE t.id = overtime_hours.timesheet_id
            AND t.foreman_id = public.get_my_staff_id()
        )
    );

-- Add comment for documentation
COMMENT ON TABLE public.overtime_hours IS 'Stores overtime hours information for timesheets';
COMMENT ON COLUMN public.overtime_hours.overtime_type IS 'Type of overtime: weekdag (25%), zaterdag (50%), zondag (100%), feestdag (150%)';
COMMENT ON COLUMN public.overtime_hours.qty_hours IS 'Number of overtime hours';
COMMENT ON COLUMN public.overtime_hours.qty_days IS 'Number of overtime days (8 hours per day)';
