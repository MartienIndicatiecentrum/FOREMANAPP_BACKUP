-- ========================================
-- DIAGNOSTIC: Check Table Locks and Performance
-- Created: 2025-10-17 12:24:00
-- Purpose: Check for locks, slow queries, and performance issues
-- ========================================

DO $$
DECLARE
    lock_count INTEGER;
    table_size TEXT;
    row_count BIGINT;
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE '🔍 TABLE PERFORMANCE & LOCKS DIAGNOSTIC';
    RAISE NOTICE '========================================';

    -- Check for locks on projects table
    SELECT COUNT(*) INTO lock_count
    FROM pg_locks l
    JOIN pg_class t ON l.relation = t.oid
    WHERE t.relname = 'projects';

    RAISE NOTICE 'Active locks on projects table: %', lock_count;

    -- Get table size
    SELECT pg_size_pretty(pg_total_relation_size('public.projects')) INTO table_size;
    RAISE NOTICE 'Table size: %', table_size;

    -- Get row count
    SELECT COUNT(*) INTO row_count FROM public.projects;
    RAISE NOTICE 'Row count: %', row_count;

    -- Check indexes
    RAISE NOTICE '';
    RAISE NOTICE 'Indexes on projects table:';
    FOR r IN
        SELECT indexname, indexdef
        FROM pg_indexes
        WHERE tablename = 'projects'
        AND schemaname = 'public'
    LOOP
        RAISE NOTICE '  - %: %', r.indexname, r.indexdef;
    END LOOP;

    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'ℹ️  If lock count > 0, there might be blocking queries';
    RAISE NOTICE 'ℹ️  If no indexes exist, full table scan on every query';
    RAISE NOTICE '========================================';
END $$;
