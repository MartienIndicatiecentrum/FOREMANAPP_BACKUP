-- Migration: Add verification code system to work_orders
-- Date: 2025-10-21
-- Purpose: Replace hardcoded "1234" verification code with secure, unique, expiring codes

-- Add verification code columns to work_orders table
ALTER TABLE work_orders
ADD COLUMN IF NOT EXISTS verification_code UUID DEFAULT gen_random_uuid(),
ADD COLUMN IF NOT EXISTS verification_code_expires_at TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '7 days'),
ADD COLUMN IF NOT EXISTS verification_code_sent_at TIMESTAMPTZ;

-- Create index for fast verification code lookups
CREATE INDEX IF NOT EXISTS idx_work_orders_verification
ON work_orders(verification_code)
WHERE verification_code IS NOT NULL AND verification_code_expires_at > NOW();

-- Add comments for documentation
COMMENT ON COLUMN work_orders.verification_code IS 'Unique verification code for client approval (replaces hardcoded 1234)';
COMMENT ON COLUMN work_orders.verification_code_expires_at IS 'Expiration timestamp for verification code (default: 7 days from generation)';
COMMENT ON COLUMN work_orders.verification_code_sent_at IS 'Timestamp when verification code was sent to client';

-- Generate verification codes for existing work orders that don't have them
UPDATE work_orders
SET
  verification_code = gen_random_uuid(),
  verification_code_expires_at = NOW() + INTERVAL '7 days'
WHERE verification_code IS NULL;

-- Success message
DO $$
BEGIN
  RAISE NOTICE 'Verification code system successfully added to work_orders table';
  RAISE NOTICE 'Existing work orders have been assigned unique verification codes';
  RAISE NOTICE 'Codes expire 7 days after generation';
END $$;
