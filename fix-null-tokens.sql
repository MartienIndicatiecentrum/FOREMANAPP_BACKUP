-- Fix NULL token fields that should be empty strings
-- Run this in Supabase Studio SQL Editor: http://127.0.0.1:54323

-- Update auth.users to set empty strings instead of NULL for token fields
UPDATE auth.users
SET
  confirmation_token = COALESCE(confirmation_token, ''),
  recovery_token = COALESCE(recovery_token, ''),
  email_change_token_new = COALESCE(email_change_token_new, ''),
  email_change = COALESCE(email_change, ''),
  phone_change_token = COALESCE(phone_change_token, ''),
  phone_change = COALESCE(phone_change, ''),
  reauthentication_token = COALESCE(reauthentication_token, '')
WHERE id = '2e7781f9-64dd-47aa-bace-451e931066f9';

-- Verify the fix
SELECT
  'Token Fields' as check_type,
  id,
  email,
  confirmation_token = '' as confirmation_token_fixed,
  recovery_token = '' as recovery_token_fixed,
  email_change_token_new = '' as email_change_token_fixed,
  email_change = '' as email_change_fixed,
  phone_change_token = '' as phone_change_token_fixed,
  phone_change = '' as phone_change_fixed
FROM auth.users
WHERE id = '2e7781f9-64dd-47aa-bace-451e931066f9';
