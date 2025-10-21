# Voormanapp RLS Security Status & Audit Report

**Generated:** 2025-01-20
**Project:** Voormanapp - Construction Timesheet Management System
**Database:** Supabase PostgreSQL with Row Level Security (RLS)

---

## 🎯 Executive Summary

### Critical Security Status

**🚨 IMMEDIATE ACTION REQUIRED**

- **12 tables** have RLS enabled but **ZERO policies** → All INSERT/UPDATE/DELETE operations will fail
- **3 tables** have **NO RLS** → Completely open access (potential security risk)
- **6 tables** properly secured with policies

### Risk Assessment

| Risk Level | Count | Tables | Impact |
|-----------|-------|---------|--------|
| 🔴 **CRITICAL** | 12 | Missing policies | Application broken, data operations blocked |
| 🟡 **MEDIUM** | 3 | No RLS | Data exposure risk, unauthorized access possible |
| 🟢 **SECURE** | 6 | Properly configured | Functioning correctly |

---

## 📊 Complete Table Analysis

### 🔴 CRITICAL - Tables with RLS Enabled but NO Policies (12)

These tables will **block ALL data operations** (INSERT/UPDATE/DELETE):

| # | Table Name | Purpose | Operations Blocked |
|---|-----------|---------|-------------------|
| 1 | `timesheets` | Daily work reports | ❌ Cannot create/edit timesheets |
| 2 | `timesheet_entries` | Worker hour entries | ❌ Cannot add workers to timesheets |
| 3 | `machine_usage` | Equipment tracking | ❌ Cannot log machine usage |
| 4 | `overtime_hours` | Overtime tracking | ❌ Cannot record overtime |
| 5 | `weekly_statements` | Weekly invoices | ❌ Cannot generate statements |
| 6 | `rate_cards` | Pricing/rates | ❌ Cannot update rates |
| 7 | `pdf_configuration` | PDF settings | ❌ Cannot configure PDFs |
| 8 | `saved_emails` | Email history | ❌ Cannot save emails |
| 9 | `work_order_signatures` | Digital signatures | ❌ Cannot store signatures |
| 10 | `client_portal_users` | Portal accounts | ❌ Cannot create portal users |
| 11 | `client_access` | Client access mapping | ❌ Cannot grant client access |
| 12 | `user_client_access` | User-client links | ❌ Cannot link users to clients |

**Impact:** Core application features completely non-functional until policies are added.

---

### 🟢 SECURE - Tables with Proper RLS Policies (6)

| Table Name | Policies | Operations Secured |
|-----------|----------|-------------------|
| `clients` | 7 policies | ✅ Full CRUD with role-based access |
| `locations` | 4 policies | ✅ Full CRUD with role-based access |
| `projects` | 4 policies | ✅ Full CRUD with role-based access |
| `profiles` | 4 policies | ✅ User profile management |
| `user_roles` | 6 policies | ✅ Role management with self-read |
| `work_orders` | 3 policies | ✅ Office/Admin work order access |

**Status:** These tables are functioning correctly and securely.

---

### 🟡 MEDIUM RISK - Tables WITHOUT RLS (3)

These tables are **completely open** - any authenticated user can read/write:

| Table Name | Purpose | Risk Description |
|-----------|---------|-----------------|
| `functions` | Job function types | Low risk - mostly read-only reference data |
| `machines` | Equipment list | Low risk - mostly read-only reference data |
| `staff` | Employee records | ⚠️ **MEDIUM RISK** - Contains sensitive employee data |

**Recommendation:** Enable RLS on `staff` table immediately. Functions and machines can remain open as reference data if preferred.

---

## 🔧 FIX INSTRUCTIONS

### Step 1: Apply Comprehensive Fix (RECOMMENDED)

**Execute this single file to fix all 12 tables:**

```bash
# File location
supabase/migrations/fix_all_rls_policies.sql
```

**To apply:**
1. Open Supabase Studio → SQL Editor
2. Open the file `fix_all_rls_policies.sql`
3. Click "Run" to execute all policies at once
4. Verify with the verification queries at the bottom of the file

**Estimated time:** 2-3 minutes for complete fix

---

### Step 2: Verify Success

Run this query after applying fixes:

```sql
-- Check that all tables now have policies
SELECT
  tablename,
  COUNT(*) as policy_count
FROM pg_policies
WHERE schemaname = 'public'
AND tablename IN (
  'timesheets', 'timesheet_entries', 'machine_usage', 'overtime_hours',
  'weekly_statements', 'rate_cards', 'pdf_configuration', 'saved_emails',
  'work_order_signatures', 'client_portal_users', 'client_access', 'user_client_access'
)
GROUP BY tablename
ORDER BY tablename;
```

**Expected result:** All 12 tables should show 4-5 policies each.

---

### Step 3: Optional - Secure Open Tables

If you want to also secure `staff`, `machines`, and `functions`:

```sql
-- Enable RLS on staff table
ALTER TABLE public.staff ENABLE ROW LEVEL SECURITY;

-- Add policies for staff (example)
CREATE POLICY "Users can read staff"
ON public.staff FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role IN ('FOREMAN', 'OFFICE', 'ADMIN')
  )
);

-- Repeat for INSERT, UPDATE, DELETE as needed
```

---

## 📋 Policy Structure Reference

All policies follow this consistent pattern:

### Read Access (SELECT)
- **FOREMAN, OFFICE, ADMIN** can read all records
- Some tables allow users to read their own records

### Write Access (INSERT)
- **FOREMAN, OFFICE, ADMIN** can create records
- Client portal tables: ADMIN only

### Update Access (UPDATE)
- **OFFICE, ADMIN** can update records
- More restrictive than INSERT for data integrity

### Delete Access (DELETE)
- **ADMIN ONLY** can delete records
- Maximum protection against accidental deletion

---

## 🎭 Role-Based Access Summary

### FOREMAN Role
- ✅ Read: clients, projects, locations, machines, rate_cards, timesheets, entries
- ✅ Create: timesheets, timesheet_entries, machine_usage, overtime_hours
- ❌ Update: Most tables (OFFICE/ADMIN only)
- ❌ Delete: None

### OFFICE Role
- ✅ Read: All operational tables
- ✅ Create: All operational tables + weekly_statements, rate_cards
- ✅ Update: Most operational tables
- ❌ Delete: None (ADMIN only)

### ADMIN Role
- ✅ Full access to all tables
- ✅ Can manage client portal users
- ✅ Can delete records (only role with delete permissions)

### CLIENT Role
- ✅ Read: Own work_orders, own weekly_statements (via client portal)
- ❌ Create/Update/Delete: None (read-only portal access)

---

## 🔍 Diagnostic Queries

### Find Tables with RLS but No Policies

```sql
SELECT
  t.tablename,
  t.rowsecurity as rls_enabled,
  COUNT(p.policyname) as policy_count
FROM pg_tables t
LEFT JOIN pg_policies p ON p.tablename = t.tablename
WHERE t.schemaname = 'public'
AND t.rowsecurity = true
GROUP BY t.tablename, t.rowsecurity
HAVING COUNT(p.policyname) = 0;
```

### List All Policies by Table

```sql
SELECT
  tablename,
  policyname,
  cmd,
  roles,
  permissive
FROM pg_policies
WHERE schemaname = 'public'
ORDER BY tablename, cmd;
```

### Check User Roles

```sql
SELECT
  ur.user_id,
  ur.role,
  p.email
FROM public.user_roles ur
LEFT JOIN auth.users au ON au.id = ur.user_id
LEFT JOIN public.profiles p ON p.id = ur.user_id
ORDER BY ur.role, p.email;
```

---

## 🚀 Post-Fix Testing Checklist

After applying the fix, test these operations:

- [ ] **Foreman Portal**
  - [ ] Create new timesheet
  - [ ] Add workers to timesheet
  - [ ] Log machine usage
  - [ ] Submit timesheet

- [ ] **Office Portal**
  - [ ] View submitted timesheets
  - [ ] Generate weekly statement
  - [ ] Update rate cards
  - [ ] Create work order

- [ ] **Client Portal**
  - [ ] Login as client user
  - [ ] View work orders
  - [ ] View weekly statements

- [ ] **Admin Functions**
  - [ ] Create new client portal user
  - [ ] Assign client access
  - [ ] Update project details
  - [ ] Delete test records

---

## 📝 Change History

| Date | Change | Applied By |
|------|--------|-----------|
| 2025-01-20 | Initial RLS audit completed | System |
| 2025-01-20 | Added policies for clients, projects, locations | User |
| 2025-01-20 | **PENDING** - Fix remaining 12 tables | **TO BE APPLIED** |

---

## 🔗 Related Files

- **SQL Fix:** `supabase/migrations/fix_all_rls_policies.sql`
- **Migration History:** `supabase/migrations/`
- **Frontend Auth:** `src/hooks/useAuth.tsx`
- **Supabase Client:** `src/integrations/supabase/client.ts`

---

## 💡 Best Practices Going Forward

1. **Always enable RLS** on new tables during creation
2. **Test policies** with different user roles before production
3. **Document** policy logic for complex access patterns
4. **Audit regularly** - run diagnostic queries monthly
5. **Version control** all policy changes via migrations
6. **Use consistent naming** - follow pattern: "Role can action table"

---

## ⚠️ Security Notes

### What RLS Protects
- ✅ Prevents unauthorized data access via API
- ✅ Enforces role-based permissions at database level
- ✅ Works even if frontend has bugs or is compromised

### What RLS Doesn't Protect
- ❌ SQL injection (use parameterized queries)
- ❌ Authentication bypass (handled by Supabase Auth)
- ❌ Service role key exposure (never expose in client code)

### Critical Reminders
- **Service Role Key** bypasses ALL RLS policies - keep it server-side only
- **Anon Key** respects RLS - safe to expose in frontend
- **Always test** policy changes with real user sessions
- **Monitor logs** for policy violations in production

---

## 📞 Support

For questions about this security audit:
- Review Supabase RLS docs: https://supabase.com/docs/guides/auth/row-level-security
- Check migration files in: `supabase/migrations/`
- Test policies in: Supabase Studio → Authentication → Policies

---

**END OF REPORT**
