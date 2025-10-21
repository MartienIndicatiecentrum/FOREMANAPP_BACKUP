-- Check functions table structure
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'functions'
ORDER BY ordinal_position;

-- Check sample data
SELECT id, code, label, description
FROM public.functions
LIMIT 5;
