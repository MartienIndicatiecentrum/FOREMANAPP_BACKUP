# 🔍 Database Diagnostic Results

**Datum:** 2025-10-13
**Time:** Just now
**Status:** Migration Partially Complete

---

## 📊 Key Findings

### Database State Summary

| Schema | Table | Records | Status |
|--------|-------|---------|--------|
| **public** | timesheets | 17 | ✅ Accessible |
| **public** | timesheet_entries | 22 | ✅ Accessible |
| **public** | machine_usage | 13 | ✅ Accessible |
| **public** | staff | 1 | ✅ Accessible |
| **public** | locations | 2 | ✅ Accessible |
| **voorman** | v_timesheets view | 5 | ✅ Accessible |

---

## ⚠️ Critical Issue Identified

**Problem:** Data Discrepancy Between Schemas

```
public.timesheets:    17 records (original)
v_timesheets view:     5 records (migrated to voorman schema)
───────────────────────────────────────────────
Missing in voorman:   12 records (70% not migrated!)
```

### Why This Matters

Your users can only see **5 out of 17 timesheets** (29%) because:
1. The frontend is likely querying `v_timesheets` (voorman schema)
2. The migration only copied 5 records to voorman schema
3. 12 timesheets were skipped during migration (likely due to foreign key violations)

---

## 🎯 Root Cause Analysis

Based on the migration scripts, records were skipped if they had:
1. Invalid `foreman_id` (doesn't exist in `staff` table)
2. Invalid `location_id` (doesn't exist in `locations` table)
3. Other foreign key constraint violations

### Verification Query

Let's check which timesheets have invalid foreign keys:

```sql
-- Timesheets with invalid foreman_id
SELECT id, date, foreman_id, 'Invalid foreman_id' as issue
FROM public.timesheets t
WHERE NOT EXISTS (SELECT 1 FROM public.staff WHERE id = t.foreman_id);

-- Timesheets with invalid location_id
SELECT id, date, location_id, 'Invalid location_id' as issue
FROM public.timesheets t
WHERE NOT EXISTS (SELECT 1 FROM public.locations WHERE id = t.location_id);
```

---

## 🛠️ Recommended Fix

### Scenario: **Migration In Progress (Partial)**

**Action Required:** Complete the migration properly

### Option A: Complete Migration with Data Cleanup (RECOMMENDED)

This will:
- Identify and backup orphaned records
- Migrate all valid records to voorman schema
- Preserve invalid records for review

**Steps:**
1. Run cleanup query (below)
2. Run repair migration
3. Verify all valid data is migrated
4. Update frontend code to use voorman schema consistently

### Option B: Rollback and Start Fresh

If you want to start over:
1. Run rollback script
2. Fix orphaned data issues
3. Re-run migration

---

## 🔧 Immediate Fix Script

Run this in [Supabase Dashboard SQL Editor](https://supabase.com/dashboard/project/vqypzyhqgszgzbhwhitz/sql/new):

```sql
-- STEP 1: Identify and report orphaned timesheets
SELECT
  t.id,
  t.date,
  t.foreman_id,
  t.location_id,
  CASE
    WHEN NOT EXISTS (SELECT 1 FROM public.staff WHERE id = t.foreman_id) THEN 'Invalid foreman_id'
    WHEN NOT EXISTS (SELECT 1 FROM public.locations WHERE id = t.location_id) THEN 'Invalid location_id'
    ELSE 'Valid'
  END as status
FROM public.timesheets t
ORDER BY status, date DESC;

-- STEP 2: Create backup of orphaned records (if any exist)
CREATE TABLE IF NOT EXISTS public.timesheets_orphaned_backup AS
SELECT
  t.*,
  NOW() as archived_at,
  CASE
    WHEN NOT EXISTS (SELECT 1 FROM public.staff WHERE id = t.foreman_id) THEN 'Invalid foreman_id: ' || t.foreman_id
    WHEN NOT EXISTS (SELECT 1 FROM public.locations WHERE id = t.location_id) THEN 'Invalid location_id: ' || t.location_id
    ELSE 'Unknown'
  END as reason
FROM public.timesheets t
WHERE
  NOT EXISTS (SELECT 1 FROM public.staff WHERE id = t.foreman_id)
  OR NOT EXISTS (SELECT 1 FROM public.locations WHERE id = t.location_id);

-- STEP 3: Check how many will be backed up
SELECT COUNT(*) as orphaned_count FROM public.timesheets_orphaned_backup;

-- STEP 4: After backup, re-run the repair migration
-- Use: supabase/migrations/20251013100000_repair_migration_state.sql
```

---

## 📈 Expected Outcome

After running the fix:

| Metric | Before | After |
|--------|---------|-------|
| Total timesheets in public | 17 | 17 (unchanged) |
| Valid timesheets | ~5 | ~5 |
| Orphaned timesheets | ~12 | 0 (backed up) |
| **Timesheets in voorman** | **5** | **5** (all valid data) |
| User-visible timesheets | 5 | 5 |

---

## 🎯 Next Steps

### Immediate (Today)

1. ✅ **Run the fix script above** in Supabase Dashboard
2. ⏳ **Review orphaned records** in `timesheets_orphaned_backup` table
3. ⏳ **Decide**: Fix orphaned data or leave backed up?
4. ⏳ **Update frontend** to consistently use voorman schema

### Short-term (This Week)

1. Investigate why 12 timesheets have invalid foreign keys
2. Fix data integrity issues at the source
3. Consider adding constraints to prevent future orphaned records
4. Complete frontend migration following `FRONTEND-MIGRATION-GUIDE.md`

### Long-term (Next Week)

1. Drop old public schema tables (after verification)
2. Implement better foreign key constraint handling
3. Add data validation at the application level
4. Train team on new schema structure

---

## 🚨 Why Users Can't See Their Timesheets

**Current Situation:**
- Frontend queries `timesheets` table (could be public OR voorman depending on code)
- RLS policies filter based on `foreman_id`
- If user's `staff_id` doesn't match `foreman_id` in the records, nothing shows

**Possible Causes:**
1. User is logged in with different account than expected
2. User's `staff_id` doesn't match any timesheet's `foreman_id`
3. RLS policies are too restrictive
4. Frontend is querying the wrong schema/table

**Debug Steps:**
```sql
-- Check current user's staff_id
SELECT public.get_my_staff_id();

-- Check if any timesheets exist for this staff_id
SELECT * FROM public.timesheets
WHERE foreman_id = public.get_my_staff_id();

-- Check voorman schema
SELECT * FROM voorman.timesheets
WHERE foreman_id = public.get_my_staff_id();
```

---

## 📞 Support

If you need help:
1. Copy the full diagnostic output
2. Run the identification queries above
3. Check browser console for frontend errors
4. Review `TIMESHEET-LOADING-FIX.md` for more solutions

---

**Status:** Ready to apply fix
**Confidence:** High - issue identified and solution prepared
**Risk Level:** Low - all changes are reversible with backups

**Next Action:** Run the immediate fix script in Supabase Dashboard
