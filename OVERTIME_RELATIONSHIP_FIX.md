# Overtime Hours Relationship Fix

## Problem
The error "Could not find a relationship between 'timesheet_entries' and 'overtime_hours' in the schema cache" occurred when trying to load the timesheet approval page.

## Root Cause
1. The `public.overtime_hours` table was missing a proper foreign key relationship to `timesheet_entries`
2. There were orphaned records in `overtime_hours` with invalid `timesheet_entry_id` values
3. The database schema was using a hybrid approach with both views and tables, which complicated the relationship detection

## Solution Applied
Migration `20251018000000_create_overtime_hours_view.sql` was created and applied, which:

1. **Verified Column Existence**: Checked if `timesheet_entry_id` column exists (it did)
2. **Cleaned Orphaned Data**: Found and cleaned 2 orphaned references by setting them to NULL
3. **Added Foreign Key Constraint**:
   - Created proper foreign key: `public.overtime_hours.timesheet_entry_id -> voorman.timesheet_entries.id`
   - This is necessary because `public.timesheet_entries` is a view, not a table
4. **Added Missing Columns**:
   - `day` (TEXT): Day of the week (Ma, Di, Wo, Do, Vr, Za, Zo)
   - `hours` (INTEGER): Number of overtime hours (0-24)
   - `minutes` (INTEGER): Number of overtime minutes (0-59)
   - `confirmed` (BOOLEAN): Confirmation status
5. **Created Index**: Added index on `timesheet_entry_id` for better query performance

## Database Schema Structure
```
public.timesheets (table)
  ↓
public.timesheet_entries (VIEW → voorman.timesheet_entries)
  ↑
public.overtime_hours.timesheet_entry_id (FK to voorman.timesheet_entries.id)
```

## Next Steps

### Option 1: Refresh Schema Cache (Recommended)
The fastest way to resolve the issue is to refresh Supabase's schema cache:

1. Go to your Supabase Dashboard
2. Navigate to **Settings** → **API**
3. Click **Refresh Schema** or wait a few minutes for auto-refresh
4. Try loading the timesheet approval page again

### Option 2: Restart Supabase Project
If refreshing the schema doesn't work:

1. Go to your Supabase Dashboard
2. Navigate to **Settings** → **General**
3. Click **Pause Project** and wait for it to pause
4. Click **Resume Project**
5. Wait for the project to fully restart
6. Try loading the timesheet approval page again

### Option 3: Alternative Query Approach
If the relationship still isn't detected, the frontend code in `TimesheetApproval.tsx` can be modified to fetch `overtime_hours` separately using a manual join.

## Testing the Fix
After refreshing the schema cache, test by:

1. Navigate to the timesheet approval page: `/timesheet-approval/{id}`
2. Verify that the page loads without errors
3. Check that overtime hours are displayed correctly for each timesheet entry
4. Verify that the foreign key relationship is working by checking that overtime hours are associated with the correct timesheet entries

## Related Files
- **Migration**: `supabase/migrations/20251018000000_create_overtime_hours_view.sql`
- **Frontend**: `src/pages/TimesheetApproval.tsx` (lines 123-128)
- **View Definition**: `supabase/migrations/20251017114000_fix_timesheet_entries_view_add_missing_columns.sql`

## Database Changes Summary
```sql
-- Added foreign key constraint
ALTER TABLE public.overtime_hours
ADD CONSTRAINT overtime_hours_timesheet_entry_id_fkey
FOREIGN KEY (timesheet_entry_id)
REFERENCES voorman.timesheet_entries(id)
ON DELETE CASCADE;

-- Added missing columns
ALTER TABLE public.overtime_hours
ADD COLUMN day TEXT CHECK (day IN ('Ma', 'Di', 'Wo', 'Do', 'Vr', 'Za', 'Zo')),
ADD COLUMN hours INTEGER DEFAULT 0 CHECK (hours >= 0 AND hours <= 24),
ADD COLUMN minutes INTEGER DEFAULT 0 CHECK (minutes >= 0 AND minutes <= 59),
ADD COLUMN confirmed BOOLEAN DEFAULT false;

-- Created index
CREATE INDEX idx_overtime_hours_entry_id ON public.overtime_hours(timesheet_entry_id);
```

## Verification Query
Run this in your Supabase SQL Editor to verify the fix:

```sql
-- Check foreign key constraint
SELECT
    tc.constraint_name,
    tc.table_name,
    kcu.column_name,
    ccu.table_schema AS foreign_table_schema,
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
    ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage AS ccu
    ON ccu.constraint_name = tc.constraint_name
WHERE tc.constraint_type = 'FOREIGN KEY'
    AND tc.table_name = 'overtime_hours'
    AND kcu.column_name = 'timesheet_entry_id';

-- Should return:
-- constraint_name: overtime_hours_timesheet_entry_id_fkey
-- table_name: overtime_hours
-- column_name: timesheet_entry_id
-- foreign_table_schema: voorman
-- foreign_table_name: timesheet_entries
-- foreign_column_name: id
```

## Status
✅ Migration applied successfully
✅ Foreign key constraint created
✅ Orphaned data cleaned (2 records)
✅ Missing columns added
✅ Index created

⏳ **Pending**: Schema cache refresh in Supabase Dashboard
