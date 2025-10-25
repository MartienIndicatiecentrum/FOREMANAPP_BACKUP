-- ========================================
-- DIAGNOSTIC: Simple Table Status Check
-- Created: 2025-10-17 12:25:00
-- Purpose: Simple check for basic table info
-- ========================================

DO $$
DECLARE
    lock_count INTEGER;
    row_count BIGINT;
    r RECORD;
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE '🔍 PROJECTS TABLE STATUS';
    RAISE NOTICE '========================================';

    -- Check for locks
    SELECT COUNT(*) INTO lock_count
    FROM pg_locks l
    JOIN pg_class t ON l.relation = t.oid
    WHERE t.relname = 'projects';

    RAISE NOTICE 'Active locks: %', lock_count;

    -- Get row count using the current user's permissions
    BEGIN
        SELECT COUNT(*) INTO row_count FROM public.projects;
        RAISE NOTICE 'Total rows: %', row_count;
        RAISE NOTICE '✅ SELECT query succeeded!';
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE '❌ SELECT query failed: %', SQLERRM;
        row_count := -1;
    END;

    -- List indexes
    RAISE NOTICE '';
    RAISE NOTICE 'Indexes:';
    FOR r IN
        SELECT indexname
        FROM pg_indexes
        WHERE tablename = 'projects'
        AND schemaname = 'public'
    LOOP
        RAISE NOTICE '  - %', r.indexname;
    END LOOP;

    RAISE NOTICE '========================================';
END $$;
