# Timesheet Loading Fix Guide

## Problem
Dagstaten (timesheets) worden niet geladen. Error message: "Fout bij laden - Kon dagstaten niet laden"

## Root Cause
De database migratie naar separate schemas (`voorman` en `kantoor`) is gedeeltelijk voltooid, maar niet afgemaakt vanwege network issues. De frontend code queries mogelijk tables die niet (meer) bestaan of niet toegankelijk zijn.

---

## Diagnostic Steps

### Step 1: Check Database State
Run this query in [Supabase Dashboard SQL Editor](https://supabase.com/dashboard/project/vqypzyhqgszgzbhwhitz/sql/new):

```sql
-- Copy the contents of check_database_state.sql
```

Or open `check_database_state.sql` in this project root and copy-paste into Supabase Dashboard.

### Step 2: Interpret Results

**Scenario A: Both schemas exist with data**
- `public.timesheets` has data
- `voorman.timesheets` has data
→ **Action**: Migration is complete but code needs updating

**Scenario B: Only public schema has data**
- `public.timesheets` has data
- `voorman.timesheets` is empty or doesn't exist
→ **Action**: Migration needs to be completed or rolled back

**Scenario C: Only voorman schema has data**
- `public.timesheets` is empty
- `voorman.timesheets` has data
→ **Action**: Migration complete, update frontend code

**Scenario D: No data in either**
→ **Action**: Check if user is logged in correctly, verify staff record exists

---

## Solutions by Scenario

### Solution A: Complete the Migration (If Partial)

If `voorman` schema exists but is empty:

1. Go to Supabase Dashboard SQL Editor
2. Run the repair migration: `supabase/migrations/20251013100000_repair_migration_state.sql`
3. Wait for completion
4. Verify data was copied: `SELECT COUNT(*) FROM voorman.timesheets;`
5. Proceed to Solution C

### Solution B: Roll Back Migration (If Broken)

If migration is in a bad state:

1. Go to Supabase Dashboard SQL Editor
2. Run rollback script: `supabase/migrations/rollback/rollback_schema_migration.sql`
3. Verify: `SELECT COUNT(*) FROM public.timesheets;`
4. Frontend code should work again immediately

### Solution C: Update Frontend Code (If Migration Complete)

If `voorman.timesheets` has your data, update these files:

**Files to update:**
1. ✅ `src/components/foreman/TimesheetList.tsx` - Already added error logging
2. `src/components/foreman/TimesheetForm.tsx` - Update INSERT queries
3. `src/components/foreman/TimesheetDetail.tsx` - Update SELECT queries
4. `src/components/office/OfficeDashboard.tsx` - Update queries if needed
5. `src/components/office/TimesheetOverview.tsx` - Update queries if needed

**How to update:**
See `FRONTEND-MIGRATION-GUIDE.md` for detailed component-by-component instructions.

### Solution D: Check Authentication & Permissions

If no data is found in any table:

1. Check browser console for detailed error (refresh the page)
2. Verify user is logged in: Check `useAuth()` hook
3. Verify staff record exists:
```sql
SELECT * FROM public.staff WHERE user_id = 'YOUR_USER_ID';
```
4. Check RLS policies are working:
```sql
SELECT * FROM pg_policies WHERE schemaname IN ('public', 'voorman');
```

---

## Quick Fix (Emergency)

If you need timesheets working IMMEDIATELY and don't care about migration:

### Option 1: Disable RLS Temporarily (Development Only!)
```sql
ALTER TABLE public.timesheets DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.timesheet_entries DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.machine_usage DISABLE ROW LEVEL SECURITY;
```
⚠️ **WARNING**: Only do this in development! Never in production!

### Option 2: Create Admin Policy (Development)
```sql
-- Give yourself full access temporarily
CREATE POLICY "temp_admin_access" ON public.timesheets
  FOR ALL USING (true) WITH CHECK (true);
```

---

## Next Steps

1. **Open browser console** (F12) and refresh the dagstaten page
2. **Copy the error details** that appear in console
3. **Run the diagnostic query** (`check_database_state.sql`) in Supabase Dashboard
4. **Choose the appropriate solution** based on the results
5. **Test** by refreshing the timesheets page

---

## Files Created

- ✅ `check_database_state.sql` - Database diagnostic query
- ✅ `TIMESHEET-LOADING-FIX.md` - This guide
- ✅ Updated `TimesheetList.tsx` - Better error logging

---

## Support

If issues persist:
1. Check `MIGRATION-STATUS-REPORT.md` for detailed migration status
2. Check `DATABASE-ARCHITECTURE-PROPOSAL.md` for schema structure
3. Check browser console for detailed errors
4. Check Supabase logs: https://supabase.com/dashboard/project/vqypzyhqgszgzbhwhitz/logs/explorer

---

## Common Errors and Fixes

### Error: "relation does not exist"
**Cause**: Table name is wrong or migration didn't create tables
**Fix**: Run diagnostic query to check which tables exist

### Error: "permission denied for table"
**Cause**: RLS policies are blocking access
**Fix**: Check RLS policies, verify user has correct role

### Error: "foreign key violation"
**Cause**: Referenced data (staff, locations) doesn't exist
**Fix**: Verify foreign key data exists:
```sql
SELECT * FROM public.staff WHERE active = true;
SELECT * FROM public.locations WHERE active = true;
```

### Error: "no rows returned"
**Cause**: Either no timesheets exist, or RLS is filtering them out
**Fix**: Check if timesheets exist and verify foreman_id matches your staff_id:
```sql
-- Check your staff_id
SELECT id FROM public.staff WHERE user_id = auth.uid();

-- Check timesheets for that foreman
SELECT * FROM public.timesheets WHERE foreman_id = 'YOUR_STAFF_ID';
```

---

**Last Updated**: 2025-10-13
**Status**: Diagnostic added, waiting for database state check
