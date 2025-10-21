-- Delete the incorrectly created user first
-- Then we'll use Supabase Auth API to create it properly

-- Step 1: Delete existing user and related data
DO $$
DECLARE
  v_user_id uuid;
BEGIN
  -- Get user ID
  SELECT id INTO v_user_id
  FROM auth.users
  WHERE email = 'admin.test@voormanapp.nl';

  IF v_user_id IS NOT NULL THEN
    RAISE NOTICE 'Deleting user: %', v_user_id;

    -- Delete from user_roles
    DELETE FROM user_roles WHERE user_id = v_user_id;

    -- Delete from profiles
    DELETE FROM profiles WHERE id = v_user_id;

    -- Delete from auth.users
    DELETE FROM auth.users WHERE id = v_user_id;

    RAISE NOTICE 'User deleted successfully';
  ELSE
    RAISE NOTICE 'User not found';
  END IF;
END $$;

-- Verify deletion
SELECT 'Users after deletion:' as info;
SELECT id, email FROM auth.users WHERE email LIKE '%admin%';
