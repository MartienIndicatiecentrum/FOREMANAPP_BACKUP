-- Test queries to debug the loading issues

-- Test 1: Can we select from timesheets?
SELECT COUNT(*) as timesheet_count FROM timesheets;

-- Test 2: Can we select with basic joins?
SELECT
    t.id,
    t.date,
    t.status,
    s.full_name as foreman_name
FROM timesheets t
LEFT JOIN staff s ON s.id = t.foreman_id
LIMIT 5;

-- Test 3: Can we select with location and project joins?
SELECT
    t.id,
    t.date,
    t.status,
    l.name as location_name,
    p.name as project_name
FROM timesheets t
LEFT JOIN locations l ON l.id = t.location_id
LEFT JOIN projects p ON p.id = l.project_id
LIMIT 5;

-- Test 4: Check if we have any submitted or locked timesheets
SELECT status, COUNT(*) as count
FROM timesheets
GROUP BY status;
