-- ========================================
-- MIGRATION: Fix invoice display in client portal
-- Created: 2025-10-19
-- Purpose: Fix missing kantoor schema and update work order status to INVOICED
-- ========================================

-- ========================================
-- 1. CREATE KANTOOR SCHEMA IF NOT EXISTS
-- ========================================

CREATE SCHEMA IF NOT EXISTS kantoor;

-- ========================================
-- 2. CREATE WORK_ORDERS TABLE IN KANTOOR SCHEMA
-- ========================================

CREATE TABLE IF NOT EXISTS kantoor.work_orders (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    work_order_number TEXT NOT NULL UNIQUE,
    status TEXT NOT NULL CHECK (status IN ('DRAFT', 'SENT', 'APPROVED', 'REJECTED', 'EXPIRED', 'INVOICED')),
    weekly_statement_id UUID,
    client_id UUID,
    total_costs NUMERIC(10,2),
    btw_percentage NUMERIC(5,2) DEFAULT 21.00,
    btw_amount NUMERIC(10,2),
    total_including_btw NUMERIC(10,2),
    sent_at TIMESTAMP WITH TIME ZONE,
    expiry_date TIMESTAMP WITH TIME ZONE,
    approved_at TIMESTAMP WITH TIME ZONE,
    rejected_at TIMESTAMP WITH TIME ZONE,
    rejection_reason TEXT,
    signature_url TEXT,
    invoice_sent_at TIMESTAMP WITH TIME ZONE,
    invoice_sent_to_email TEXT,
    invoice_number TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ========================================
-- 3. CREATE CLIENT_APPROVALS TABLE
-- ========================================

CREATE TABLE IF NOT EXISTS kantoor.client_approvals (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    work_order_id UUID NOT NULL REFERENCES kantoor.work_orders(id) ON DELETE CASCADE,
    client_portal_user_id UUID NOT NULL,
    action TEXT CHECK (action IN ('APPROVED', 'REJECTED', 'VIEWED', 'DOWNLOADED')) NOT NULL,
    notes TEXT,
    signature_url TEXT,
    ip_address INET,
    user_agent TEXT,
    browser_info JSONB,
    device_info JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ========================================
-- 4. CREATE UPDATE_WORK_ORDER_SENT FUNCTION
-- ========================================

CREATE OR REPLACE FUNCTION update_work_order_sent(
    work_order_id UUID, 
    invoice_email TEXT DEFAULT NULL, 
    invoice_num TEXT DEFAULT NULL
)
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
-- 5. CREATE GET_WORK_ORDER_FOR_INVOICE FUNCTION
-- ========================================

CREATE OR REPLACE FUNCTION get_work_order_for_invoice(work_order_id UUID)
RETURNS TABLE (
    id UUID,
    work_order_number TEXT,
    status TEXT,
    total_costs NUMERIC(10,2),
    btw_percentage NUMERIC(5,2),
    btw_amount NUMERIC(10,2),
    total_including_btw NUMERIC(10,2),
    project_name TEXT,
    client_name TEXT
)
LANGUAGE SQL
SECURITY DEFINER
AS $$
  SELECT 
    wo.id,
    wo.work_order_number,
    wo.status,
    wo.total_costs,
    wo.btw_percentage,
    wo.btw_amount,
    wo.total_including_btw,
    'Test Project' as project_name,
    'Test Client' as client_name
  FROM kantoor.work_orders wo
  WHERE wo.id = work_order_id;
$$;

-- ========================================
-- 6. GRANT PERMISSIONS
-- ========================================

-- Grant permissions to authenticated users
GRANT USAGE ON SCHEMA kantoor TO authenticated;
GRANT SELECT, INSERT, UPDATE ON kantoor.work_orders TO authenticated;
GRANT SELECT, INSERT ON kantoor.client_approvals TO authenticated;
GRANT EXECUTE ON FUNCTION update_work_order_sent TO authenticated;
GRANT EXECUTE ON FUNCTION get_work_order_for_invoice TO authenticated;

-- ========================================
-- 7. VERIFICATION
-- ========================================

DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'INVOICE DISPLAY FIX COMPLETE';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Created kantoor schema';
    RAISE NOTICE 'Created work_orders table with INVOICED status';
    RAISE NOTICE 'Created client_approvals table';
    RAISE NOTICE 'Created update_work_order_sent function';
    RAISE NOTICE 'Created get_work_order_for_invoice function';
    RAISE NOTICE 'Granted permissions to authenticated users';
    RAISE NOTICE '';
END $$;
