-- Check timesheets with their foreman details
SELECT
    t.id,
    t.date,
    t.status,
    t.foreman_id,
    s.full_name as foreman_name,
    s.user_id as foreman_user_id,
    l.name as location_name,
    (SELECT COUNT(*) FROM timesheet_entries WHERE timesheet_id = t.id) as entry_count
FROM timesheets t
LEFT JOIN staff s ON t.foreman_id = s.id
LEFT JOIN locations l ON t.location_id = l.id
ORDER BY t.date DESC
LIMIT 10;

-- Check if there are any timesheets at all
SELECT COUNT(*) as total_timesheets FROM timesheets;

-- Check staff records and their user_id connections
SELECT
    id,
    full_name,
    user_id,
    active
FROM staff
WHERE active = true
ORDER BY full_name;
