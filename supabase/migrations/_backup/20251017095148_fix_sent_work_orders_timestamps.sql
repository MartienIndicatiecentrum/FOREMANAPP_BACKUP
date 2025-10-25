-- ========================================
-- MIGRATION: Fix SENT Work Orders Missing Timestamps
-- Created: 2025-10-17
-- Purpose: Update SENT work orders that are missing sent_at and expiry_date
-- Issue: sendWorkOrder function was only setting status, not timestamps
-- ========================================

-- ========================================
-- 1. FIX SENT WORK ORDERS WITH MISSING TIMESTAMPS
-- ========================================

-- Update SENT work orders that don't have sent_at set
-- Use created_at as a fallback for sent_at, and set expiry_date to 7 days after that
UPDATE kantoor.work_orders
SET
    sent_at = COALESCE(sent_at, created_at),
    expiry_date = COALESCE(expiry_date, created_at + INTERVAL '7 days')
WHERE status = 'SENT'
  AND (sent_at IS NULL OR expiry_date IS NULL);

-- ========================================
-- 2. VERIFICATION
-- ========================================

DO $$
DECLARE
    sent_count INTEGER;
    missing_sent_at INTEGER;
    missing_expiry INTEGER;
BEGIN
    -- Count total SENT work orders
    SELECT COUNT(*) INTO sent_count
    FROM kantoor.work_orders
    WHERE status = 'SENT';

    -- Count SENT work orders still missing sent_at
    SELECT COUNT(*) INTO missing_sent_at
    FROM kantoor.work_orders
    WHERE status = 'SENT' AND sent_at IS NULL;

    -- Count SENT work orders still missing expiry_date
    SELECT COUNT(*) INTO missing_expiry
    FROM kantoor.work_orders
    WHERE status = 'SENT' AND expiry_date IS NULL;

    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'SENT WORK ORDERS TIMESTAMP FIX';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Total SENT work orders: %', sent_count;
    RAISE NOTICE 'Missing sent_at: %', missing_sent_at;
    RAISE NOTICE 'Missing expiry_date: %', missing_expiry;
    RAISE NOTICE '';

    IF missing_sent_at = 0 AND missing_expiry = 0 THEN
        RAISE NOTICE 'SUCCESS: All SENT work orders now have timestamps!';
    ELSE
        RAISE WARNING 'WARNING: Some SENT work orders still missing timestamps!';
    END IF;

    RAISE NOTICE '========================================';
END $$;

-- ========================================
-- MIGRATION COMPLETE
-- ========================================
