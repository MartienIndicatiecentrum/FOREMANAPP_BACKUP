-- Migration: Create overtime_hours table with confirmed column
-- This fixes the error: "Could not find the 'confirmed' column of 'overtime_hours' in the schema cache"

CREATE TABLE IF NOT EXISTS public.overtime_hours (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    timesheet_id UUID NOT NULL REFERENCES public.timesheets(id) ON DELETE CASCADE,
    timesheet_entry_id UUID REFERENCES public.timesheet_entries(id) ON DELETE CASCADE,
    overtime_type TEXT NOT NULL CHECK (overtime_type IN ('weekdag', 'zaterdag', 'zondag', 'feestdag')),
    day TEXT, -- Day of the week (Ma, Di, Wo, Do, Vr, Za, Zo)
    hours NUMERIC(5, 2) DEFAULT 0 CHECK (hours >= 0),
    minutes INTEGER DEFAULT 0 CHECK (minutes >= 0 AND minutes < 60),
    qty_hours NUMERIC(5, 2) DEFAULT 0 CHECK (qty_hours >= 0),
    qty_days NUMERIC(5, 2) DEFAULT 0 CHECK (qty_days >= 0),
    notes TEXT,
    confirmed BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_overtime_hours_timesheet_id ON public.overtime_hours(timesheet_id);
CREATE INDEX IF NOT EXISTS idx_overtime_hours_timesheet_entry_id ON public.overtime_hours(timesheet_entry_id);
CREATE INDEX IF NOT EXISTS idx_overtime_hours_confirmed ON public.overtime_hours(confirmed);

-- Add comments
COMMENT ON TABLE public.overtime_hours IS 'Detailed overtime hours tracking per timesheet entry';
COMMENT ON COLUMN public.overtime_hours.confirmed IS 'Confirmation status for billing and administration';
COMMENT ON COLUMN public.overtime_hours.overtime_type IS 'Type of overtime: weekdag (weekday), zaterdag (Saturday), zondag (Sunday), feestdag (holiday)';
COMMENT ON COLUMN public.overtime_hours.day IS 'Day of the week in Dutch format (Ma, Di, Wo, Do, Vr, Za, Zo)';
