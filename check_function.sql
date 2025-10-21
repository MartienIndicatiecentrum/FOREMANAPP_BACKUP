-- Check if update_work_order_sent function exists and what it does
SELECT 
    routine_name,
    routine_definition,
    routine_type
FROM information_schema.routines 
WHERE routine_name = 'update_work_order_sent' 
AND routine_schema = 'public';

-- Check work_orders table structure
SELECT column_name, data_type, is_nullable
FROM information_schema.columns 
WHERE table_name = 'work_orders' 
AND table_schema = 'kantoor'
ORDER BY ordinal_position;

-- Check if INVOICED status is allowed
SELECT constraint_name, check_clause
FROM information_schema.check_constraints 
WHERE constraint_name LIKE '%status%' 
AND table_name = 'work_orders';
