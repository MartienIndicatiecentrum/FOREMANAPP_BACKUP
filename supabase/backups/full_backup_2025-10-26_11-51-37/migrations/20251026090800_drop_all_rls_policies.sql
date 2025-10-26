-- Drop ALL RLS policies from ALL tables for testing
-- This is the nuclear option - no security restrictions at all

DO $$
DECLARE
    policy_record RECORD;
BEGIN
    -- Loop through all RLS policies in public schema
    FOR policy_record IN
        SELECT 
            schemaname,
            tablename,
            policyname
        FROM pg_policies
        WHERE schemaname = 'public'
        ORDER BY tablename, policyname
    LOOP
        -- Drop each policy
        BEGIN
            EXECUTE format('DROP POLICY IF EXISTS %I ON %I.%I', 
                policy_record.policyname,
                policy_record.schemaname,
                policy_record.tablename
            );
            RAISE NOTICE 'Dropped policy: %.%.%', 
                policy_record.schemaname,
                policy_record.tablename,
                policy_record.policyname;
        EXCEPTION WHEN OTHERS THEN
            RAISE WARNING 'Could not drop policy %.%.% - Error: %', 
                policy_record.schemaname,
                policy_record.tablename,
                policy_record.policyname,
                SQLERRM;
        END;
    END LOOP;
END $$;

-- Also check kantoor schema for policies
DO $$
DECLARE
    policy_record RECORD;
BEGIN
    -- Loop through all RLS policies in kantoor schema
    FOR policy_record IN
        SELECT 
            schemaname,
            tablename,
            policyname
        FROM pg_policies
        WHERE schemaname = 'kantoor'
        ORDER BY tablename, policyname
    LOOP
        -- Drop each policy
        BEGIN
            EXECUTE format('DROP POLICY IF EXISTS %I ON %I.%I', 
                policy_record.policyname,
                policy_record.schemaname,
                policy_record.tablename
            );
            RAISE NOTICE 'Dropped policy: %.%.%', 
                policy_record.schemaname,
                policy_record.tablename,
                policy_record.policyname;
        EXCEPTION WHEN OTHERS THEN
            RAISE WARNING 'Could not drop policy %.%.% - Error: %', 
                policy_record.schemaname,
                policy_record.tablename,
                policy_record.policyname,
                SQLERRM;
        END;
    END LOOP;
END $$;

-- Verify no policies remain
SELECT 
  'Remaining policies:' as info,
  schemaname,
  tablename,
  policyname,
  cmd
FROM pg_policies
WHERE schemaname IN ('public', 'kantoor')
ORDER BY schemaname, tablename, policyname;

