-- ========================================
-- MIGRATION: Add invoice send tracking to work_orders
-- Created: 2025-10-19
-- Purpose: Track when invoices are sent, including timestamp and email address
-- ========================================

-- ========================================
-- 1. ADD INVOICE SEND TRACKING COLUMNS
-- ========================================

-- Add columns to track invoice sending
ALTER TABLE kantoor.work_orders 
ADD COLUMN IF NOT EXISTS invoice_sent_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS invoice_sent_to_email TEXT,
ADD COLUMN IF NOT EXISTS invoice_number TEXT;

-- ========================================
-- 2. ADD COMMENTS FOR NEW COLUMNS
-- ========================================

COMMENT ON COLUMN kantoor.work_orders.invoice_sent_at IS 'Timestamp when invoice was sent to client';
COMMENT ON COLUMN kantoor.work_orders.invoice_sent_to_email IS 'Email address where invoice was sent';
COMMENT ON COLUMN kantoor.work_orders.invoice_number IS 'Invoice number generated for this work order';

-- ========================================
-- 3. UPDATE INVOICE SEND FUNCTION
-- ========================================

-- Update the function to track invoice sending details
CREATE OR REPLACE FUNCTION update_work_order_sent(work_order_id UUID, invoice_email TEXT DEFAULT NULL, invoice_num TEXT DEFAULT NULL)
RETURNS VOID
LANGUAGE SQL
SECURITY DEFINER
AS $$
  UPDATE kantoor.work_orders 
  SET 
    status = 'INVOICED',
    invoice_sent_at = NOW(),
    invoice_sent_to_email = invoice_email,
    invoice_number = invoice_num,
    updated_at = NOW()
  WHERE id = work_order_id;
$$;

-- ========================================
-- 4. VERIFICATION
-- ========================================

DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'INVOICE SEND TRACKING ADDED';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Added invoice_sent_at, invoice_sent_to_email, and invoice_number columns';
    RAISE NOTICE 'Updated update_work_order_sent function to track email and invoice number';
    RAISE NOTICE '';
END $$;
