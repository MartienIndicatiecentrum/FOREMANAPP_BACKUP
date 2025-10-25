-- ========================================
-- MIGRATION: Add INVOICED status to work_orders
-- Created: 2025-01-30
-- Purpose: Add new status INVOICED to track when invoice has been sent to client
-- Issue: Need to distinguish between work order approval and invoice sending
-- ========================================

-- ========================================
-- 1. UPDATE STATUS CONSTRAINT TO INCLUDE INVOICED
-- ========================================

-- Drop the existing constraint
ALTER TABLE kantoor.work_orders DROP CONSTRAINT IF EXISTS work_orders_status_check;

-- Add the new constraint with INVOICED status
ALTER TABLE kantoor.work_orders ADD CONSTRAINT work_orders_status_check 
CHECK (status IN ('DRAFT', 'SENT', 'APPROVED', 'REJECTED', 'EXPIRED', 'INVOICED'));

-- ========================================
-- 2. UPDATE STATUS COMMENTS
-- ========================================

COMMENT ON COLUMN kantoor.work_orders.status IS 'DRAFT: being prepared, SENT: sent to client awaiting approval, APPROVED: client approved, REJECTED: client rejected, EXPIRED: approval deadline passed, INVOICED: invoice has been sent to client';

-- ========================================
-- 3. UPDATE DATABASE FUNCTION TO SET INVOICED STATUS
-- ========================================

-- Update the function to set status to INVOICED when invoice is sent
CREATE OR REPLACE FUNCTION update_work_order_sent(work_order_id UUID)
RETURNS VOID
LANGUAGE SQL
SECURITY DEFINER
AS $$
  UPDATE kantoor.work_orders 
  SET 
    status = 'INVOICED',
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
    RAISE NOTICE 'WORK ORDERS INVOICED STATUS ADDED';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Added INVOICED status to work_orders table';
    RAISE NOTICE 'Updated update_work_order_sent function to set INVOICED status';
    RAISE NOTICE 'Status flow: DRAFT → SENT → APPROVED → INVOICED';
    RAISE NOTICE '';
END $$;
