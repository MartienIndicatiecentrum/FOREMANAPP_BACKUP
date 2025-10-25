-- Find where the clients table actually exists
SELECT
    schemaname,
    tablename,
    tableowner
FROM pg_tables
WHERE tablename = 'clients';

-- Also check for views
SELECT
    schemaname,
    viewname,
    viewowner
FROM pg_views
WHERE viewname = 'clients';

-- Show all tables in kantoor schema
SELECT tablename
FROM pg_tables
WHERE schemaname = 'kantoor'
ORDER BY tablename;

-- Show work_orders table structure
SELECT
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns
WHERE table_schema = 'kantoor'
  AND table_name = 'work_orders'
ORDER BY ordinal_position;
