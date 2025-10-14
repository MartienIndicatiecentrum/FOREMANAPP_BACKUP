-- Fix missing staff records for auth users
-- Run this in Supabase SQL Editor

-- Get the user IDs for the users without staff records
DO $$
DECLARE
  test_user_id UUID;
  martien_user_id UUID;
BEGIN
  -- Get user IDs from auth.users
  SELECT id INTO test_user_id FROM auth.users WHERE email = 'test@voormanapp.nl';
  SELECT id INTO martien_user_id FROM auth.users WHERE email = 'martienstrik@hotmail.com';

  -- Check if test@voormanapp.nl exists and create staff record
  IF test_user_id IS NOT NULL THEN
    -- Check if staff record already exists
    IF NOT EXISTS (SELECT 1 FROM kantoor.staff WHERE email = 'test@voormanapp.nl') THEN
      INSERT INTO kantoor.staff (
        full_name,
        email,
        user_id,
        active,
        created_at,
        updated_at
      ) VALUES (
        'Test Gebruiker',
        'test@voormanapp.nl',
        test_user_id,
        true,
        NOW(),
        NOW()
      );
      RAISE NOTICE '✅ Created staff record for test@voormanapp.nl';
    ELSE
      -- Update user_id if not linked
      UPDATE kantoor.staff
      SET user_id = test_user_id, updated_at = NOW()
      WHERE email = 'test@voormanapp.nl' AND user_id IS NULL;
      RAISE NOTICE '✅ Linked existing staff record for test@voormanapp.nl';
    END IF;
  END IF;

  -- Check if martienstrik@hotmail.com exists and create staff record
  IF martien_user_id IS NOT NULL THEN
    -- Check if staff record already exists
    IF NOT EXISTS (SELECT 1 FROM kantoor.staff WHERE email = 'martienstrik@hotmail.com') THEN
      INSERT INTO kantoor.staff (
        full_name,
        email,
        user_id,
        active,
        created_at,
        updated_at
      ) VALUES (
        'Martien Strik',
        'martienstrik@hotmail.com',
        martien_user_id,
        true,
        NOW(),
        NOW()
      );
      RAISE NOTICE '✅ Created staff record for martienstrik@hotmail.com';
    ELSE
      -- Update user_id if not linked
      UPDATE kantoor.staff
      SET user_id = martien_user_id, updated_at = NOW()
      WHERE email = 'martienstrik@hotmail.com' AND user_id IS NULL;
      RAISE NOTICE '✅ Linked existing staff record for martienstrik@hotmail.com';
    END IF;
  END IF;
END $$;

-- Verify the staff records
SELECT
  s.id,
  s.full_name,
  s.email,
  s.user_id,
  s.active,
  u.email as auth_email
FROM kantoor.staff s
LEFT JOIN auth.users u ON s.user_id = u.id
WHERE s.email IN ('test@voormanapp.nl', 'martienstrik@hotmail.com', 'mediummartien1@gmail.com')
ORDER BY s.created_at DESC;
