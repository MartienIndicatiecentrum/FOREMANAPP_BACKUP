-- Remove foreign key constraint on timesheets.foreman_id
-- This allows foreman_id to be either a staff.id or a user.id from auth.users
-- Making the system more flexible for non-staff users (like admins) to create timesheets

ALTER TABLE public.timesheets
  DROP CONSTRAINT IF EXISTS timesheets_foreman_id_fkey;

-- Verify the constraint was removed
SELECT
  conname AS constraint_name,
  conrelid::regclass AS table_name,
  confrelid::regclass AS referenced_table
FROM pg_constraint
WHERE conrelid = 'public.timesheets'::regclass
  AND conname LIKE '%foreman_id%';
