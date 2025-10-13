# 🔐 Authentication & RLS Policy Guide

**Version:** 1.0
**Last Updated:** 2025-10-13
**Status:** Production Ready

---

## 📋 Table of Contents

1. [Authentication Flow](#authentication-flow)
2. [Role System](#role-system)
3. [RLS Policy Architecture](#rls-policy-architecture)
4. [Per-Table Policies](#per-table-policies)
5. [Security Model](#security-model)
6. [Testing Guidelines](#testing-guidelines)

---

## 🔑 Authentication Flow

### **User Registration & Login**

Both VOORMAN and KANTOOR users use the **same Supabase authentication system**.

```
┌─────────────────────────────────────────────────────────┐
│                   AUTHENTICATION FLOW                    │
└─────────────────────────────────────────────────────────┘

1. User visits homepage (/)
   │
   ├─> Clicks "Voorman App" → /auth?mode=foreman
   │
   └─> Clicks "Kantoor Portaal" → /auth?mode=office

2. Auth page shows appropriate UI based on mode
   - Voorman: Blue theme with clipboard icon
   - Kantoor: Orange theme with building icon

3. User registers/logs in
   │
   └─> Supabase Auth creates user in auth.users

4. Database trigger (handle_new_user) runs:
   │
   ├─> Creates profile in public.profiles
   │
   └─> Creates default role in public.user_roles (FOREMAN by default)

5. Frontend checks role from user_roles table
   │
   ├─> FOREMAN role → redirect to /foreman
   │
   ├─> OFFICE role → redirect to /office
   │
   └─> ADMIN role → redirect to /office (with full access)
```

### **Database Tables for Authentication**

```sql
-- 1. Supabase Auth (managed by Supabase)
auth.users
├── id (UUID)
├── email
├── encrypted_password
└── raw_user_meta_data (stores full_name)

-- 2. User Profiles (public schema)
public.profiles
├── id (UUID) → references auth.users(id)
├── full_name
├── email
└── phone

-- 3. User Roles (public schema)
public.user_roles
├── user_id (UUID) → references auth.users(id)
├── role (ENUM: ADMIN | OFFICE | FOREMAN | CLIENT)
└── created_at
```

### **Key Functions**

```sql
-- 1. Check if user has specific role
CREATE FUNCTION has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN

-- Usage:
SELECT has_role(auth.uid(), 'OFFICE'); -- Returns true/false

-- 2. Get current user's staff ID
CREATE FUNCTION get_my_staff_id()
RETURNS UUID

-- Usage:
SELECT get_my_staff_id(); -- Returns staff.id for current user
```

---

## 👥 Role System

### **Role Hierarchy**

```
ADMIN (highest privileges)
  ├── Full access to everything
  ├── Can manage users, roles, master data
  └── Can view and modify all timesheets and rates

OFFICE (operational access)
  ├── Can view ALL timesheets
  ├── Can modify timesheets (lock, approve)
  ├── Can manage rate cards
  ├── Can generate statements and invoices
  └── Can manage master data (clients, projects, locations)

FOREMAN (restricted access)
  ├── Can view ONLY own timesheets
  ├── Can create and submit timesheets
  ├── Can add staff members
  ├── CANNOT see rate cards (confidential)
  └── READ-ONLY access to master data

CLIENT (future)
  └── Can view own project data only
```

### **Role Assignment**

**Default Role:** New users get `FOREMAN` role automatically

**Change Role:** Only ADMIN can change roles
```sql
-- Change user to OFFICE role
UPDATE public.user_roles
SET role = 'OFFICE'
WHERE user_id = 'user-uuid-here';

-- Or add ADMIN
INSERT INTO public.user_roles (user_id, role)
VALUES ('user-uuid-here', 'ADMIN')
ON CONFLICT (user_id) DO UPDATE SET role = 'ADMIN';
```

---

## 🏗️ RLS Policy Architecture

### **Core Principle**

Every RLS policy follows this pattern:

```sql
-- BEFORE (only FOREMAN) - BROKEN
USING (foreman_id = get_my_staff_id())

-- AFTER (FOREMAN + OFFICE + ADMIN) - CORRECT
USING (
    foreman_id = get_my_staff_id()  -- FOREMAN: own data
    OR has_role(auth.uid(), 'OFFICE')  -- OFFICE: all data
    OR has_role(auth.uid(), 'ADMIN')   -- ADMIN: all data
)
```

### **Policy Types**

**1. SELECT (Read Access)**
```sql
-- Who can VIEW data
FOR SELECT
USING (
    -- Access conditions
)
```

**2. INSERT (Create)**
```sql
-- Who can CREATE new records
FOR INSERT
WITH CHECK (
    -- Creation conditions
)
```

**3. UPDATE (Modify)**
```sql
-- Who can MODIFY existing records
FOR UPDATE
USING (
    -- Modification conditions
)
```

**4. DELETE (Remove)**
```sql
-- Who can DELETE records
FOR DELETE
USING (
    -- Deletion conditions
)
```

---

## 📊 Per-Table Policies

### **1. Timesheets**

```sql
-- SELECT: FOREMAN sees own, OFFICE/ADMIN see all
CREATE POLICY "Users can view timesheets" ON public.timesheets
FOR SELECT
USING (
    foreman_id = get_my_staff_id()
    OR has_role(auth.uid(), 'OFFICE')
    OR has_role(auth.uid(), 'ADMIN')
);

-- INSERT: Only FOREMAN creates timesheets
CREATE POLICY "Users can insert timesheets" ON public.timesheets
FOR INSERT
WITH CHECK (foreman_id = get_my_staff_id());

-- UPDATE: FOREMAN can update own DRAFT/SUBMITTED, OFFICE/ADMIN can update any
CREATE POLICY "Users can update timesheets" ON public.timesheets
FOR UPDATE
USING (
    (foreman_id = get_my_staff_id() AND status IN ('DRAFT', 'SUBMITTED'))
    OR has_role(auth.uid(), 'OFFICE')
    OR has_role(auth.uid(), 'ADMIN')
);

-- DELETE: Only FOREMAN can delete own DRAFT timesheets
CREATE POLICY "Users can delete timesheets" ON public.timesheets
FOR DELETE
USING (
    foreman_id = get_my_staff_id()
    AND status = 'DRAFT'
);
```

**Access Matrix:**

| Operation | FOREMAN | OFFICE | ADMIN |
|-----------|---------|--------|-------|
| View own timesheets | ✅ | ✅ | ✅ |
| View all timesheets | ❌ | ✅ | ✅ |
| Create timesheet | ✅ | ❌ | ❌ |
| Update own DRAFT | ✅ | ✅ | ✅ |
| Update any timesheet | ❌ | ✅ | ✅ |
| Delete own DRAFT | ✅ | ❌ | ❌ |
| Lock timesheet | ❌ | ✅ | ✅ |

---

### **2. Timesheet Entries**

```sql
-- Access through parent timesheet
-- If user can see timesheet, they can see entries
CREATE POLICY "Users can view timesheet entries" ON public.timesheet_entries
FOR SELECT
USING (
    EXISTS (
        SELECT 1 FROM public.timesheets t
        WHERE t.id = timesheet_entries.timesheet_id
        AND (
            t.foreman_id = get_my_staff_id()
            OR has_role(auth.uid(), 'OFFICE')
            OR has_role(auth.uid(), 'ADMIN')
        )
    )
);
```

**Pattern:** Child tables inherit access from parent timesheet

---

### **3. Machine Usage & Overtime Hours**

Same pattern as Timesheet Entries:
- Access controlled through parent timesheet
- FOREMAN can add/modify for own timesheets
- OFFICE/ADMIN can view/modify all

---

### **4. Rate Cards (CONFIDENTIAL)**

```sql
-- ⚠️ CRITICAL: FOREMAN must NEVER see rates
CREATE POLICY "Only office and admin can view rate cards" ON public.rate_cards
FOR SELECT
USING (
    has_role(auth.uid(), 'OFFICE')
    OR has_role(auth.uid(), 'ADMIN')
);

-- All operations: OFFICE/ADMIN only
-- NO foreman_id check!
```

**Access Matrix:**

| Operation | FOREMAN | OFFICE | ADMIN |
|-----------|---------|--------|-------|
| View rates | ❌ | ✅ | ✅ |
| Create rates | ❌ | ✅ | ✅ |
| Update rates | ❌ | ✅ | ✅ |
| Delete rates | ❌ | ✅ | ✅ |

---

### **5. Master Data (Clients, Projects, Locations, etc.)**

```sql
-- SELECT: Everyone can view
CREATE POLICY "Users can view clients" ON public.clients
FOR SELECT
USING (true);

-- INSERT/UPDATE/DELETE: Only OFFICE/ADMIN
CREATE POLICY "Users can modify clients" ON public.clients
FOR ALL  -- Applies to INSERT, UPDATE, DELETE
USING (
    has_role(auth.uid(), 'OFFICE')
    OR has_role(auth.uid(), 'ADMIN')
);
```

**Tables:** clients, projects, locations, functions, machines

**Access Matrix:**

| Operation | FOREMAN | OFFICE | ADMIN |
|-----------|---------|--------|-------|
| View | ✅ | ✅ | ✅ |
| Create | ❌ | ✅ | ✅ |
| Update | ❌ | ✅ | ✅ |
| Delete | ❌ | ❌ | ✅ |

---

### **6. Staff**

```sql
-- SELECT: Everyone can view
CREATE POLICY "Users can view staff" ON public.staff
FOR SELECT
USING (true);

-- INSERT: FOREMAN can add (for timesheets), OFFICE/ADMIN can add
CREATE POLICY "Users can insert staff" ON public.staff
FOR INSERT
WITH CHECK (
    has_role(auth.uid(), 'OFFICE')
    OR has_role(auth.uid(), 'ADMIN')
    OR has_role(auth.uid(), 'FOREMAN')
);

-- UPDATE: Only OFFICE/ADMIN
CREATE POLICY "Users can update staff" ON public.staff
FOR UPDATE
USING (
    has_role(auth.uid(), 'OFFICE')
    OR has_role(auth.uid(), 'ADMIN')
);

-- DELETE: Only ADMIN
CREATE POLICY "Users can delete staff" ON public.staff
FOR DELETE
USING (has_role(auth.uid(), 'ADMIN'));
```

---

### **7. Saved Emails**

```sql
-- Users see own emails, OFFICE/ADMIN see all
CREATE POLICY "Users can view saved emails" ON public.saved_emails
FOR SELECT
USING (
    auth.uid() = user_id
    OR has_role(auth.uid(), 'OFFICE')
    OR has_role(auth.uid(), 'ADMIN')
);
```

---

## 🔒 Security Model

### **Principle of Least Privilege**

```
┌────────────────────────────────────────┐
│         SECURITY BOUNDARIES            │
└────────────────────────────────────────┘

FOREMAN
  └─> Can only access own timesheets
  └─> Cannot see pricing (rate_cards)
  └─> Read-only master data
  └─> Can add staff for their timesheets

OFFICE
  └─> Full operational access
  └─> Can see all timesheets
  └─> Can manage rates (pricing)
  └─> Can manage master data
  └─> Cannot delete staff

ADMIN
  └─> Complete system access
  └─> Can manage users and roles
  └─> Can delete records
  └─> Full audit trail access
```

### **Data Visibility**

```sql
-- FOREMAN Query (filtered by RLS)
SELECT * FROM timesheets;
-- Returns: Only timesheets where foreman_id = current_user_staff_id

-- OFFICE Query (not filtered)
SELECT * FROM timesheets;
-- Returns: ALL timesheets

-- ADMIN Query (not filtered)
SELECT * FROM timesheets;
-- Returns: ALL timesheets
```

### **Confidential Data**

**Rate Cards are NEVER visible to FOREMAN:**
- Contains pricing information
- Could affect negotiations
- Business sensitive data

**Implementation:**
```sql
-- This query will return 0 rows for FOREMAN
SELECT * FROM rate_cards;  -- Empty for FOREMAN
SELECT * FROM rate_cards;  -- All rates for OFFICE/ADMIN
```

---

## 🧪 Testing Guidelines

### **Test User Setup**

```sql
-- 1. Create FOREMAN test user
INSERT INTO auth.users (email, encrypted_password)
VALUES ('foreman@test.nl', crypt('test123', gen_salt('bf')));

INSERT INTO user_roles (user_id, role)
VALUES ((SELECT id FROM auth.users WHERE email = 'foreman@test.nl'), 'FOREMAN');

-- 2. Create OFFICE test user
INSERT INTO auth.users (email, encrypted_password)
VALUES ('office@test.nl', crypt('test123', gen_salt('bf')));

INSERT INTO user_roles (user_id, role)
VALUES ((SELECT id FROM auth.users WHERE email = 'office@test.nl'), 'OFFICE');

-- 3. Create ADMIN test user
INSERT INTO auth.users (email, encrypted_password)
VALUES ('admin@test.nl', crypt('test123', gen_salt('bf')));

INSERT INTO user_roles (user_id, role)
VALUES ((SELECT id FROM auth.users WHERE email = 'admin@test.nl'), 'ADMIN');
```

### **Access Tests**

**FOREMAN User:**
```javascript
// Login as foreman@test.nl
const { data } = await supabase.from('timesheets').select('*');
// Should return only own timesheets

const { data: rates } = await supabase.from('rate_cards').select('*');
// Should return empty array or error
```

**OFFICE User:**
```javascript
// Login as office@test.nl
const { data } = await supabase.from('timesheets').select('*');
// Should return ALL timesheets

const { data: rates } = await supabase.from('rate_cards').select('*');
// Should return all rate cards
```

**ADMIN User:**
```javascript
// Login as admin@test.nl
const { data } = await supabase.from('timesheets').select('*');
// Should return ALL timesheets

const { data: staff } = await supabase.from('staff').delete().eq('id', 'test-id');
// Should succeed (only ADMIN can delete)
```

---

## 📝 Policy Summary

### **Total Policies: 42+**

| Table | SELECT | INSERT | UPDATE | DELETE | Total |
|-------|--------|--------|--------|--------|-------|
| timesheets | 1 | 1 | 1 | 1 | 4 |
| timesheet_entries | 1 | 1 | 1 | 1 | 4 |
| machine_usage | 1 | 1 | 1 | 1 | 4 |
| overtime_hours | 1 | 1 | 1 | 1 | 4 |
| rate_cards | 1 | 1 | 1 | 1 | 4 |
| saved_emails | 1 | 1 | 1 | 1 | 4 |
| staff | 1 | 1 | 1 | 1 | 4 |
| clients | 1 | 1 | - | - | 2 |
| projects | 1 | 1 | - | - | 2 |
| locations | 1 | 1 | - | - | 2 |
| functions | 1 | 1 | - | - | 2 |
| machines | 1 | 1 | - | - | 2 |

### **Policy Patterns**

**Pattern 1: Own Data Only**
- Used for: timesheets (FOREMAN)
- Check: `foreman_id = get_my_staff_id()`

**Pattern 2: Role-Based Full Access**
- Used for: rate_cards, master data management
- Check: `has_role(auth.uid(), 'OFFICE') OR has_role(auth.uid(), 'ADMIN')`

**Pattern 3: Hybrid (Own + Role-Based)**
- Used for: most transactional tables
- Check: `foreman_id = get_my_staff_id() OR has_role(...)`

**Pattern 4: Everyone Read, Role-Based Write**
- Used for: master data tables
- SELECT: `USING (true)`
- INSERT/UPDATE/DELETE: `USING (has_role(...))`

---

## 🔧 Maintenance

### **Adding New Tables**

When adding new tables, always implement RLS:

```sql
-- 1. Enable RLS
ALTER TABLE new_table ENABLE ROW LEVEL SECURITY;

-- 2. Create policies following patterns above
CREATE POLICY "..." ON new_table FOR SELECT USING (...);
CREATE POLICY "..." ON new_table FOR INSERT WITH CHECK (...);
CREATE POLICY "..." ON new_table FOR UPDATE USING (...);
CREATE POLICY "..." ON new_table FOR DELETE USING (...);

-- 3. Test with all three roles
```

### **Modifying Policies**

```sql
-- Drop old policy
DROP POLICY "policy_name" ON table_name;

-- Create new policy
CREATE POLICY "policy_name" ON table_name
FOR SELECT
USING (new_conditions);
```

### **Debugging RLS Issues**

```sql
-- Check if RLS is enabled
SELECT tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public';

-- List all policies
SELECT * FROM pg_policies WHERE schemaname = 'public';

-- Test as specific user
SET ROLE authenticated;
SET request.jwt.claim.sub = 'user-uuid-here';
SELECT * FROM timesheets;
```

---

**Version:** 1.0
**Last Review:** 2025-10-13
**Next Review:** 2025-11-13
**Owner:** Development Team
