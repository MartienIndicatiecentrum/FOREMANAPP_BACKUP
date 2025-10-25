-- Add generate_work_order_number function to cloud database
-- This function generates work order numbers in format WO-YYYY-0001

-- First create the sequence if it doesn't exist
CREATE SEQUENCE IF NOT EXISTS work_order_sequence START 1;

-- Create the function
CREATE OR REPLACE FUNCTION public.generate_work_order_number()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    year_part TEXT;
    sequence_num INTEGER;
    wo_num TEXT;
BEGIN
    -- Get current year
    year_part := EXTRACT(YEAR FROM CURRENT_DATE)::TEXT;
    
    -- Get next sequence number
    SELECT nextval('work_order_sequence') INTO sequence_num;
    
    -- Format: WO-YYYY-0001
    wo_num := 'WO-' || year_part || '-' || LPAD(sequence_num::TEXT, 4, '0');
    
    RETURN wo_num;
END;
$$;

-- Grant permissions
GRANT ALL ON FUNCTION public.generate_work_order_number() TO anon;
GRANT ALL ON FUNCTION public.generate_work_order_number() TO authenticated;
GRANT ALL ON FUNCTION public.generate_work_order_number() TO service_role;

-- Grant sequence permissions
GRANT ALL ON SEQUENCE work_order_sequence TO anon;
GRANT ALL ON SEQUENCE work_order_sequence TO authenticated;
GRANT ALL ON SEQUENCE work_order_sequence TO service_role;
