# Trigger RETURNING Clause Fix - Summary

## Issue Diagnosed
**Error Message:** "returned row structure does not match the structure of the triggering table"

**Root Cause:**
- The `INSTEAD OF INSERT` and `UPDATE` triggers on `public.timesheet_entries` view used `RETURNING * INTO NEW`
- This attempts to return ALL columns from the `voorman.timesheet_entries` table
- The view expects a specific column structure (13 columns in a specific order)
- When the table has columns in a different order or additional columns, PostgreSQL throws a structure mismatch error

## Solution Applied
Migration: `20251017150000_fix_trigger_returning_clause.sql`

**Changes Made:**
1. **INSERT Trigger Fix:**
   - Replaced `RETURNING * INTO NEW` with explicit column list
   - Used intermediate `v_result` variable to capture RETURNING data
   - Explicitly mapped each column to NEW record to ensure correct structure

2. **UPDATE Trigger Fix:**
   - Same approach as INSERT trigger
   - Explicit RETURNING column list matching view structure
   - Individual column mapping to NEW record

**Column Order (matching view structure):**
```sql
id,
timesheet_id,
staff_id,
function_id,
hours_decimal,
break_minutes,
overtime_enabled,
overtime_day,
overtime_hours,
notes,
zzp,
created_at,
updated_at
```

## Testing Instructions

### 1. Test Timesheet Entry Creation
1. Navigate to the foreman timesheet form
2. Fill in the form:
   - Select date
   - Select location
   - Add worker with function and hours
3. Click "Opslaan" (Save)
4. ✅ Should save successfully without "structure mismatch" error

### 2. Test Timesheet Entry Update
1. Open an existing timesheet
2. Modify worker hours or details
3. Save changes
4. ✅ Should update successfully

### 3. Test with ZZP Workers
1. Add a ZZP worker to timesheet
2. Verify ZZP status is captured correctly
3. Save the entry
4. ✅ ZZP field should be stored properly

## Technical Details

### Why This Fix Works
1. **Explicit Column List:** PostgreSQL knows exactly which columns to return
2. **Intermediate Variable:** Captures all returned data into a record variable
3. **Manual Mapping:** Each column is explicitly assigned to NEW record fields
4. **Structure Guarantee:** The NEW record structure now exactly matches the view definition

### Related Migrations
- `20251017114000_fix_timesheet_entries_view_add_missing_columns.sql` - Added missing columns to view
- `20251017114001_make_timesheet_entries_view_writable.sql` - Created INSTEAD OF triggers (had the bug)
- `20251017114500_add_zzp_to_voorman_timesheet_entries.sql` - Added ZZP column
- `20251017150000_fix_trigger_returning_clause.sql` - **THIS FIX** - Fixed RETURNING clause

## Status
✅ Migration applied successfully to remote database
✅ Trigger functions updated
✅ Ready for testing

## Next Steps
1. Test the timesheet form in the application
2. Verify ZZP worker entries work correctly
3. Confirm no more "structure mismatch" errors
4. Monitor for any related issues
