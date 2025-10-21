-- Check who owns the auth.users table
SELECT
    schemaname,
    tablename,
    tableowner
FROM pg_tables
WHERE schemaname = 'auth' AND tablename = 'users';
