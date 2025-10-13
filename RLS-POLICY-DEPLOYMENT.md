# 🔐 RLS Policy Deployment Guide

**Created:** 2025-10-13
**Priority:** 🚨 CRITICAL SECURITY FIX
**Estimated Time:** 15-30 minutes

---

## 📋 What This Fixes

### **Security Issue**
Currently, OFFICE and ADMIN users **CANNOT access data** because RLS policies only check for FOREMAN role.

### **Impact**
- ❌ Kantoor portaal is **niet functioneel**
- ❌ OFFICE users kunnen geen dagstaten bekijken
- ❌ ADMIN users hebben geen volledige toegang
- ❌ Tariefbeheer mogelijk niet toegankelijk

### **Solution**
This migration adds OFFICE/ADMIN checks to ALL RLS policies, following this pattern:

```sql
-- BEFORE (only FOREMAN)
USING (foreman_id = get_my_staff_id())

-- AFTER (FOREMAN + OFFICE + ADMIN)
USING (
    foreman_id = get_my_staff_id()
    OR has_role(auth.uid(), 'OFFICE')
    OR has_role(auth.uid(), 'ADMIN')
)
```

---

## 🚀 Deployment Methods

### **Method 1: Supabase Dashboard (Recommended)**

**Step 1: Open SQL Editor**
1. Go to https://supabase.com/dashboard
2. Select your project: `vqypzyhqgszgzbhwhitz`
3. Click **SQL Editor** in left sidebar
4. Click **New Query**

**Step 2: Run Main Migration**
1. Open file: `supabase/migrations/20251013120000_fix_rls_policies_office_admin.sql`
2. Copy ENTIRE content
3. Paste into SQL Editor
4. Click **Run** (or press F5)
5. Wait for success message

**Step 3: Run Test Script**
1. Open file: `supabase/migrations/20251013120001_test_rls_policies.sql`
2. Copy ENTIRE content
3. Paste into SQL Editor
4. Click **Run**
5. Review test output (should see "ALL TESTS PASSED")

**Step 4: Verify**
```sql
-- Run this query to check policy count
SELECT tablename, COUNT(*) as policy_count
FROM pg_policies
WHERE schemaname = 'public'
GROUP BY tablename
ORDER BY tablename;

-- Expected results:
-- timesheets: 4 policies
-- timesheet_entries: 4 policies
-- machine_usage: 4 policies
-- overtime_hours: 4 policies
-- rate_cards: 4 policies
-- saved_emails: 4 policies
-- staff: 4 policies
-- clients: 2 policies
-- projects: 2 policies
-- locations: 2 policies
-- functions: 2 policies
-- machines: 2 policies
```

---

### **Method 2: Supabase CLI (Alternative)**

**Prerequisites:**
- Supabase CLI installed (`supabase --version`)
- Access token configured
- Linked to project

**Step 1: Link Project (if not linked)**
```bash
cd "C:\COMPASS ENG VERCEL BUILD\VOORMANAPP\build-work-flow\foremanapp"
supabase link --project-ref vqypzyhqgszgzbhwhitz
```

**Step 2: Push Migration**
```bash
# Push all pending migrations
supabase db push

# Or push specific migration
supabase migration apply 20251013120000_fix_rls_policies_office_admin
```

**Step 3: Verify**
```bash
# Check migration status
supabase migration list

# Run test script
supabase db execute -f supabase/migrations/20251013120001_test_rls_policies.sql
```

---

### **Method 3: Direct SQL Connection (Advanced)**

**Prerequisites:**
- PostgreSQL client (psql) installed
- Database connection string

**Step 1: Get Connection String**
1. Go to Supabase Dashboard > Settings > Database
2. Copy **Connection string** (Transaction mode)
3. Replace `[YOUR-PASSWORD]` with actual password

**Step 2: Connect and Execute**
```bash
# Connect to database
psql "postgresql://postgres:[YOUR-PASSWORD]@db.vqypzyhqgszgzbhwhitz.supabase.co:5432/postgres"

# Run migration
\i supabase/migrations/20251013120000_fix_rls_policies_office_admin.sql

# Run tests
\i supabase/migrations/20251013120001_test_rls_policies.sql

# Exit
\q
```

---

## ✅ Verification Checklist

### **1. Check Policies Created**
Run in SQL Editor:
```sql
SELECT
    tablename,
    COUNT(*) as policies,
    STRING_AGG(policyname, ', ') as policy_names
FROM pg_policies
WHERE schemaname = 'public'
AND tablename IN (
    'timesheets', 'timesheet_entries', 'machine_usage',
    'overtime_hours', 'rate_cards', 'saved_emails'
)
GROUP BY tablename
ORDER BY tablename;
```

**Expected:** Each table should have 4 policies (SELECT, INSERT, UPDATE, DELETE)

### **2. Check OFFICE/ADMIN Access**
Run in SQL Editor:
```sql
SELECT
    tablename,
    policyname,
    CASE
        WHEN definition LIKE '%OFFICE%' OR definition LIKE '%ADMIN%' THEN '✓ HAS OFFICE/ADMIN'
        ELSE '✗ MISSING'
    END as status
FROM pg_policies
WHERE schemaname = 'public'
AND tablename IN (
    'timesheets', 'timesheet_entries', 'machine_usage',
    'overtime_hours', 'rate_cards', 'saved_emails'
)
ORDER BY tablename, policyname;
```

**Expected:** All SELECT policies should show "✓ HAS OFFICE/ADMIN"

### **3. Test with Real Users**

**Create Test Users:**
```sql
-- Insert test OFFICE user role
-- Replace USER_ID with actual user ID from auth.users
INSERT INTO public.user_roles (user_id, role)
VALUES ('your-office-user-id', 'OFFICE')
ON CONFLICT (user_id) DO UPDATE SET role = 'OFFICE';
```

**Test Access:**
1. Login as FOREMAN user
   - ✅ Can see own timesheets
   - ❌ Cannot see other's timesheets
   - ❌ Cannot see rate_cards

2. Login as OFFICE user
   - ✅ Can see ALL timesheets
   - ✅ Can see rate_cards
   - ✅ Can modify timesheets

3. Login as ADMIN user
   - ✅ Can see EVERYTHING
   - ✅ Can modify EVERYTHING

### **4. Check Application**

**Frontend Tests:**
1. **Kantoor Dashboard:** `/office`
   - ✅ Dashboard loads without errors
   - ✅ Statistics show numbers
   - ✅ Dagstaten tab shows all timesheets

2. **Tarieven Beheer:** `/office` → Tarieven tab
   - ✅ Rate cards visible
   - ✅ Can create/edit/delete rates

3. **Voorman App:** `/foreman`
   - ✅ Can create timesheets
   - ✅ Can only see own timesheets
   - ❌ Cannot access rate cards

---

## 🔄 Rollback Plan

If something goes wrong, you can rollback by:

### **Option 1: Restore Previous Policies**
```sql
-- This will remove all new policies
DROP POLICY IF EXISTS "Users can view timesheets" ON public.timesheets;
DROP POLICY IF EXISTS "Users can insert timesheets" ON public.timesheets;
-- ... (continue for all policies)

-- Then re-apply old migration
-- (Copy old policy SQL from previous migration)
```

### **Option 2: Disable RLS Temporarily (UNSAFE - Only for debugging)**
```sql
-- NEVER DO THIS IN PRODUCTION!
ALTER TABLE public.timesheets DISABLE ROW LEVEL SECURITY;
-- ... (other tables)
```

---

## 📊 Expected Results

### **Before Migration:**
```
FOREMAN  → Can access own data ✅
OFFICE   → Cannot access data ❌ (BROKEN)
ADMIN    → Cannot access data ❌ (BROKEN)
```

### **After Migration:**
```
FOREMAN  → Can access own data ✅
OFFICE   → Can access all data ✅ (FIXED)
ADMIN    → Can access all data ✅ (FIXED)
```

### **Policy Count:**
```
Total policies in public schema: 42+ policies
- Timesheets: 4 policies
- Timesheet entries: 4 policies
- Machine usage: 4 policies
- Overtime hours: 4 policies
- Rate cards: 4 policies (OFFICE/ADMIN only)
- Saved emails: 4 policies
- Staff: 4 policies
- Master data (6 tables): 2 policies each (12 total)
```

---

## 🐛 Troubleshooting

### **Issue: "function has_role does not exist"**
**Solution:**
```sql
-- Check if function exists
SELECT proname FROM pg_proc WHERE proname = 'has_role';

-- If missing, create it
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.user_roles
        WHERE user_id = _user_id AND role = _role
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

### **Issue: "function get_my_staff_id does not exist"**
**Solution:**
```sql
-- Check if function exists
SELECT proname FROM pg_proc WHERE proname = 'get_my_staff_id';

-- If missing, create it
CREATE OR REPLACE FUNCTION public.get_my_staff_id()
RETURNS UUID AS $$
BEGIN
    RETURN (
        SELECT id FROM public.staff
        WHERE user_id = auth.uid()
        LIMIT 1
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

### **Issue: "policies already exist"**
**Solution:**
```sql
-- Drop all policies first
DO $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN
        SELECT policyname, tablename
        FROM pg_policies
        WHERE schemaname = 'public'
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', r.policyname, r.tablename);
    END LOOP;
END $$;

-- Then re-run the main migration
```

### **Issue: "Permission denied for table"**
**Solution:**
```sql
-- Grant permissions to authenticated users
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO authenticated;
```

---

## 📞 Support

If you encounter issues:
1. Check Supabase logs: Dashboard > Logs
2. Review test script output
3. Check browser console for frontend errors
4. Verify user roles in `user_roles` table

---

## ✅ Completion Checklist

- [ ] Backup current database (optional but recommended)
- [ ] Run main migration (20251013120000_fix_rls_policies_office_admin.sql)
- [ ] Run test script (20251013120001_test_rls_policies.sql)
- [ ] Verify all tests passed
- [ ] Test with FOREMAN user (can see own data)
- [ ] Test with OFFICE user (can see all data)
- [ ] Test Kantoor Dashboard loads
- [ ] Test Tarieven Beheer accessible
- [ ] Document completion date and any issues

---

**Migration Status:** ⏳ Pending
**Priority:** 🚨 CRITICAL
**Estimated Downtime:** None (safe to run on production)
**Reversible:** Yes (see Rollback Plan)

---

**Next Steps After This Migration:**
1. ✅ Phase 1: RLS Policies (THIS MIGRATION)
2. 📋 Phase 2: Create `weekly_statements` table
3. 📋 Phase 3: Create `zzp_invoices` table
4. 📋 Phase 4: Complete kantoor features
5. 📋 Phase 5: Documentation and training
