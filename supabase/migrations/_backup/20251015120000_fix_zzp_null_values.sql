-- Fix NULL zzp values in timesheet_entries
-- Set zzp to the staff's zzp status where timesheet_entries.zzp is NULL

UPDATE voorman.timesheet_entries te
SET zzp = CASE
  WHEN s.zzp = 'true' THEN true
  ELSE false
END
FROM public.staff s
WHERE te.staff_id = s.id
  AND te.zzp IS NULL;

-- Add a comment to document the fix
COMMENT ON COLUMN voorman.timesheet_entries.zzp IS
'ZZP status for this timesheet entry. Defaults to staff.zzp if not explicitly set.';
