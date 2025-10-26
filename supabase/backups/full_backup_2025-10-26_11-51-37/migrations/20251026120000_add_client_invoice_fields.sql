-- Add missing invoice fields to clients table
-- These fields are needed for PDF invoice generation

ALTER TABLE public.clients
ADD COLUMN IF NOT EXISTS postal_code TEXT,
ADD COLUMN IF NOT EXISTS city TEXT,
ADD COLUMN IF NOT EXISTS btw_number TEXT;

-- Update existing clients with default values if needed
COMMENT ON COLUMN public.clients.postal_code IS 'Postal code for client address';
COMMENT ON COLUMN public.clients.city IS 'City for client address';
COMMENT ON COLUMN public.clients.btw_number IS 'BTW/VAT number for invoicing';
