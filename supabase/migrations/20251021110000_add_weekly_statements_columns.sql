-- Add missing columns to weekly_statements table
-- This migration adds the columns that are expected by the frontend but missing from the database

-- Add week_start column
ALTER TABLE kantoor.weekly_statements
ADD COLUMN IF NOT EXISTS week_start DATE;

-- Add week_end column  
ALTER TABLE kantoor.weekly_statements
ADD COLUMN IF NOT EXISTS week_end DATE;

-- Add total_staff_costs column
ALTER TABLE kantoor.weekly_statements
ADD COLUMN IF NOT EXISTS total_staff_costs DECIMAL(12,2) DEFAULT 0;

-- Add total_machine_costs column
ALTER TABLE kantoor.weekly_statements
ADD COLUMN IF NOT EXISTS total_machine_costs DECIMAL(12,2) DEFAULT 0;

-- Add total_overtime_costs column (if needed)
ALTER TABLE kantoor.weekly_statements
ADD COLUMN IF NOT EXISTS total_overtime_costs DECIMAL(12,2) DEFAULT 0;

-- Add total_costs column (if needed)
ALTER TABLE kantoor.weekly_statements
ADD COLUMN IF NOT EXISTS total_costs DECIMAL(12,2) DEFAULT 0;

-- Add btw_percentage column (if needed)
ALTER TABLE kantoor.weekly_statements
ADD COLUMN IF NOT EXISTS btw_percentage DECIMAL(5,2) DEFAULT 21.00;

-- Add btw_amount column (if needed)
ALTER TABLE kantoor.weekly_statements
ADD COLUMN IF NOT EXISTS btw_amount DECIMAL(12,2);

-- Add total_including_btw column (if needed)
ALTER TABLE kantoor.weekly_statements
ADD COLUMN IF NOT EXISTS total_including_btw DECIMAL(12,2);

-- Add payment_date column (if needed)
ALTER TABLE kantoor.weekly_statements
ADD COLUMN IF NOT EXISTS payment_date DATE;

-- Add payment_reference column (if needed)
ALTER TABLE kantoor.weekly_statements
ADD COLUMN IF NOT EXISTS payment_reference TEXT;

-- Add notes column (if needed)
ALTER TABLE kantoor.weekly_statements
ADD COLUMN IF NOT EXISTS notes TEXT;

-- Add internal_notes column (if needed)
ALTER TABLE kantoor.weekly_statements
ADD COLUMN IF NOT EXISTS internal_notes TEXT;

-- Add attachments column (if needed)
ALTER TABLE kantoor.weekly_statements
ADD COLUMN IF NOT EXISTS attachments JSONB;

-- Add created_by column (if needed)
ALTER TABLE kantoor.weekly_statements
ADD COLUMN IF NOT EXISTS created_by UUID;

-- Add approved_by column (if needed)
ALTER TABLE kantoor.weekly_statements
ADD COLUMN IF NOT EXISTS approved_by UUID;

-- Add approved_at column (if needed)
ALTER TABLE kantoor.weekly_statements
ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ;

-- Update existing records with default values
UPDATE kantoor.weekly_statements
SET 
  week_start = CURRENT_DATE - INTERVAL '7 days',
  week_end = CURRENT_DATE,
  total_staff_costs = COALESCE(total_staff_costs, 0),
  total_machine_costs = COALESCE(total_machine_costs, 0),
  total_overtime_costs = COALESCE(total_overtime_costs, 0),
  total_costs = COALESCE(total_costs, 0),
  btw_percentage = COALESCE(btw_percentage, 21.00)
WHERE week_start IS NULL OR week_end IS NULL;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_weekly_statements_week_start ON kantoor.weekly_statements(week_start);
CREATE INDEX IF NOT EXISTS idx_weekly_statements_week_end ON kantoor.weekly_statements(week_end);
CREATE INDEX IF NOT EXISTS idx_weekly_statements_project_id ON kantoor.weekly_statements(project_id);
CREATE INDEX IF NOT EXISTS idx_weekly_statements_status ON kantoor.weekly_statements(status);

-- Add constraints if they don't exist
DO $$
BEGIN
    -- Add check constraint for week dates
    IF NOT EXISTS (SELECT 1 FROM information_schema.check_constraints 
                   WHERE constraint_name = 'valid_week_dates' 
                   AND table_name = 'weekly_statements' 
                   AND table_schema = 'kantoor') THEN
        ALTER TABLE kantoor.weekly_statements 
        ADD CONSTRAINT valid_week_dates CHECK (week_end > week_start);
    END IF;

    -- Add check constraint for status
    IF NOT EXISTS (SELECT 1 FROM information_schema.check_constraints 
                   WHERE constraint_name = 'weekly_statements_status_check' 
                   AND table_name = 'weekly_statements' 
                   AND table_schema = 'kantoor') THEN
        ALTER TABLE kantoor.weekly_statements 
        ADD CONSTRAINT weekly_statements_status_check 
        CHECK (status IN ('DRAFT', 'APPROVED', 'SENT', 'PAID'));
    END IF;

    -- Add check constraint for week number
    IF NOT EXISTS (SELECT 1 FROM information_schema.check_constraints 
                   WHERE constraint_name = 'weekly_statements_week_number_check' 
                   AND table_name = 'weekly_statements' 
                   AND table_schema = 'kantoor') THEN
        ALTER TABLE kantoor.weekly_statements 
        ADD CONSTRAINT weekly_statements_week_number_check 
        CHECK (week_number >= 1 AND week_number <= 53);
    END IF;

    -- Add check constraint for year
    IF NOT EXISTS (SELECT 1 FROM information_schema.check_constraints 
                   WHERE constraint_name = 'weekly_statements_year_check' 
                   AND table_name = 'weekly_statements' 
                   AND table_schema = 'kantoor') THEN
        ALTER TABLE kantoor.weekly_statements 
        ADD CONSTRAINT weekly_statements_year_check 
        CHECK (year >= 2000 AND year <= 2100);
    END IF;
END $$;
