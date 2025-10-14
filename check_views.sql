-- Check existing views in public and office schemas
SELECT
  table_schema,
  table_name,
  view_definition
FROM information_schema.views
WHERE table_schema IN ('public', 'office')
ORDER BY table_schema, table_name;

-- Check if v_timesheets_overview exists in public schema
SELECT EXISTS (
  SELECT 1
  FROM information_schema.tables
  WHERE table_schema = 'public'
    AND table_name = 'v_timesheets_overview'
    AND table_type = 'VIEW'
) AS view_exists_in_public;

-- Check if office schema exists
SELECT schema_name
FROM information_schema.schemata
WHERE schema_name = 'office';
