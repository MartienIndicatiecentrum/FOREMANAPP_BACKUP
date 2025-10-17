# Database Schema Migration Fix Summary

## Issues Fixed

### 1. Trigger RETURNING Clause Mismatch
**Error:** "returned row structure does not match the structure of the triggering table"
**Migration:** `20251017150000_fix_trigger_returning_clause.sql`

**Root Cause:**
- INSTEAD OF triggers used `RETURNING *` which returns all table columns
- View expected specific column structure
- PostgreSQL requires exact structure matching

**Solution:**
- Replaced `RETURNING *` with explicit column lists
- Used intermediate `v_result` variable
- Manually mapped each column to NEW record

**Status:** ✅ Fixed and deployed

---

### 2. Missing timesheet_entry_id Column
**Error:** "column machine_usage.timesheet_entry_id does not exist"
**Migration:** `20251017151000_add_entry_id_to_voorman_machine_usage.sql`

**Root Cause:**
- Original migration added column to `public.machine_usage`
- Later migrations moved tables to `voorman` schema
- Column wasn't migrated to `voorman` schema
- Frontend queries the `voorman` schema tables

**Solution:**
- Added `timesheet_entry_id` to `voorman.machine_usage`
- Added `timesheet_entry_id` to `voorman.overtime_hours`
- Created performance indexes
- Added missing columns: `confirmed`, `day`, `hours`, `minutes`
- Added proper FK constraints and documentation

**Columns Added:**
```sql
-- voorman.machine_usage
timesheet_entry_id UUID NULL (FK to voorman.timesheet_entries)
confirmed BOOLEAN DEFAULT false

-- voorman.overtime_hours
timesheet_entry_id UUID NULL (FK to voorman.timesheet_entries)
confirmed BOOLEAN DEFAULT false
day TEXT CHECK (day IN ('Ma', 'Di', 'Wo', 'Do', 'Vr', 'Za', 'Zo'))
hours INTEGER CHECK (hours >= 0 AND hours <= 24)
minutes INTEGER CHECK (minutes >= 0 AND minutes <= 59)
```

**Indexes Created:**
- `idx_voorman_machine_usage_entry_id` - Partial index on timesheet_entry_id
- `idx_voorman_overtime_hours_entry_id` - Partial index on timesheet_entry_id

**Status:** ✅ Fixed and deployed

---

## Schema Structure

### Current Table Locations
- **voorman schema:** timesheets, timesheet_entries, machine_usage, overtime_hours, foreman_locations, foreman_workers
- **public schema:** staff, functions, machines, locations, projects, clients, etc.

### Key Relationships
```
voorman.timesheets
  ├── voorman.timesheet_entries (FK: timesheet_id)
  │   ├── voorman.machine_usage (FK: timesheet_entry_id, optional)
  │   └── voorman.overtime_hours (FK: timesheet_entry_id, optional)
  ├── voorman.machine_usage (FK: timesheet_id, when entry_id is NULL)
  └── voorman.overtime_hours (FK: timesheet_id, when entry_id is NULL)
```

### Foreign Key Constraints
- `machine_usage.timesheet_entry_id` → `voorman.timesheet_entries(id)` ON DELETE CASCADE
- `overtime_hours.timesheet_entry_id` → `voorman.timesheet_entries(id)` ON DELETE CASCADE

---

## Testing Checklist

### Timesheet Form (TimesheetForm.tsx)
- [x] Create new timesheet with workers
- [x] Add machines to specific workers
- [x] Add general machines (no worker link)
- [x] Save successfully without errors
- [ ] Verify data persists correctly

### Timesheet List (TimesheetList.tsx)
- [x] Fetch timesheets successfully
- [x] Display worker-specific machines
- [x] Display general machines
- [x] Show ZZP status correctly
- [ ] Performance check (query speed)

### Timesheet Detail View
- [ ] View timesheet details
- [ ] See all machine usage
- [ ] Verify entry-linked machines display correctly
- [ ] Check overtime hours display

---

## Related Files

### Migrations Applied
1. `20251017114000_fix_timesheet_entries_view_add_missing_columns.sql`
2. `20251017114001_make_timesheet_entries_view_writable.sql`
3. `20251017114500_add_zzp_to_voorman_timesheet_entries.sql`
4. `20251017150000_fix_trigger_returning_clause.sql` ✅
5. `20251017151000_add_entry_id_to_voorman_machine_usage.sql` ✅

### Frontend Files Using These Columns
- `src/components/foreman/TimesheetList.tsx` (line 137, 227, 248-249, 416, 424)
- `src/components/foreman/TimesheetDetail.tsx`
- `src/components/foreman/TimesheetForm.tsx`

---

## Migration History Context

### Why Tables Moved to voorman Schema
- Better organization and security
- Separate foreman-specific data from general application data
- Improved RLS (Row Level Security) policies
- Clearer data ownership and access control

### Why timesheet_entry_id Was Missing
1. Migration `20251011120000` added column to `public.machine_usage`
2. Migration `20251013000001` moved tables to `voorman` schema
3. Column wasn't included in the schema move
4. Recent migrations only worked with `voorman` schema
5. Frontend always queries `voorman` schema (correct behavior)

---

## Prevention Measures

### For Future Migrations
1. ✅ Always check both schemas when adding columns
2. ✅ Verify foreign key references match schema locations
3. ✅ Test queries immediately after schema changes
4. ✅ Document schema-specific changes clearly
5. ✅ Use explicit schema prefixes in migrations

### Migration Checklist
- [ ] Identify affected schemas (public, voorman, etc.)
- [ ] Add columns to correct schema location
- [ ] Update all related FK constraints
- [ ] Create necessary indexes
- [ ] Test frontend queries
- [ ] Document column purposes
- [ ] Verify RLS policies

---

## Performance Notes

### Indexes Added for Optimization
- Partial indexes on `timesheet_entry_id` (only when NOT NULL)
- This optimizes queries filtering by entry-specific machines
- Reduces index size by excluding NULL values (general machines)

### Query Patterns Supported
```sql
-- Get machines for specific entry
SELECT * FROM voorman.machine_usage
WHERE timesheet_entry_id = 'entry-uuid';

-- Get general machines (no entry link)
SELECT * FROM voorman.machine_usage
WHERE timesheet_id = 'timesheet-uuid'
AND timesheet_entry_id IS NULL;

-- Get all machines for timesheet
SELECT * FROM voorman.machine_usage
WHERE timesheet_id = 'timesheet-uuid';
```

---

## Status: ✅ All Issues Resolved

Both database errors have been fixed:
1. ✅ Trigger structure mismatch - Fixed
2. ✅ Missing timesheet_entry_id column - Fixed

**Next Steps:**
1. Test the timesheet form end-to-end
2. Verify all worker and machine associations work correctly
3. Monitor for any additional schema-related issues
