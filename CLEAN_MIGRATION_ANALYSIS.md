# Clean Migration Analysis - VoormanApp

**Analysis Date:** 2025-10-20
**Purpose:** Determine essential tables for new cloud Supabase project
**Source:** Comprehensive codebase analysis (35 files, 226 table references)

---

## Executive Summary

**Recommended Approach:** Phase 4 migration (20 tables)
**Rationale:** Provides complete core functionality including client portal
**Excluded:** Optional views, legacy features, test data

---

## Essential Tables (Priority Order)

### Tier 1: Authentication & Master Data (9 tables)
**Purpose:** Foundation for any functionality

1. **profiles** (auth.users link)
   - User profile data
   - Links to Supabase Auth
   - 3 code references

2. **user_roles** (RBAC)
   - Role assignment (ADMIN, OFFICE, FOREMAN, CLIENT)
   - Portal routing logic
   - 4 code references

3. **clients** (Customer master)
   - Client information
   - Billing target
   - 11 code references

4. **staff** (Employee master)
   - Worker records
   - Most referenced: 22 times
   - Includes ZZP flag

5. **functions** (Job roles)
   - Job function codes (VOORMAN, MACHINIST, etc.)
   - Links to rate cards
   - 9 code references

6. **machines** (Equipment master)
   - Equipment catalog
   - Links to machine usage
   - 5 code references

7. **projects** (Project master)
   - Project records
   - Links to clients
   - 12 code references

8. **locations** (Job sites)
   - Site locations
   - Links to projects
   - 10 code references

9. **rate_cards** (Pricing)
   - Hourly/daily rates
   - Links to functions and machines
   - 2 code references

### Tier 2: Core Workflow (4 tables)
**Purpose:** Timesheet creation and management

10. **timesheets** (Master records)
    - Most used table: 39 references
    - Daily timesheet records
    - Status tracking (DRAFT, SUBMITTED, LOCKED)

11. **timesheet_entries** (Worker hours)
    - Individual worker entries per timesheet
    - 12 code references
    - Links to staff, functions

12. **machine_usage** (Equipment tracking)
    - Equipment usage per timesheet
    - 10 code references
    - Links to machines

13. **overtime_hours** (Extra hours)
    - Overtime tracking
    - 5 code references
    - Links to timesheet entries

### Tier 3: Billing & Statements (2 tables)
**Purpose:** Weekly billing and invoicing

14. **weekly_statements** (Billing records)
    - Weekly statement master records
    - 19 code references
    - Generated from approved timesheets

15. **work_orders** (Invoices)
    - Work order/invoice documents
    - 25 code references (second most used!)
    - Can be generated from statements

### Tier 4: Client Portal (5 tables)
**Purpose:** Client approval workflow

16. **client_portal_users** (Client auth)
    - Client portal login credentials
    - 5 code references
    - Links to auth.users

17. **client_access** (Access control)
    - Multi-client access permissions
    - 1 code reference

18. **user_client_access** (User permissions)
    - User-to-client access mapping
    - 1 code reference

19. **kantoor.client_approvals** (Approval records)
    - Client approval/rejection tracking
    - 2 code references
    - Kantoor schema

20. **work-order-signatures** (Digital signatures)
    - Signature capture for work orders
    - 2 code references

### Tier 5: Configuration (2 tables)
**Purpose:** PDF and email configuration

21. **pdf_configuration** (PDF settings)
    - PDF generation templates
    - 3 code references
    - Logo, header, footer

22. **v_saved_emails** (Email templates)
    - Saved email templates
    - 4 code references

---

## Schemas Required

### public (Primary schema)
All tables except client_approvals

### kantoor (Office-specific)
- client_approvals

---

## Functions & Views Required

### Essential Functions (From existing migration)

1. **has_role(user_id UUID, role_name TEXT)**
   - Check if user has specific role
   - Used throughout RLS policies

2. **can_access_schema(schema_name TEXT)**
   - Schema access control
   - Voorman vs Kantoor logic

3. **get_user_portals(p_user_id UUID)**
   - Returns available portals for user
   - Portal switcher logic

### Essential Views (Can add later)

These views optimize queries but aren't strictly required:
- v_timesheets (aggregated timesheet view)
- v_weekly_statements (aggregated statement view)
- v_current_rates (current rate lookup)
- v_zzp_invoices (ZZP billing)

**Recommendation:** Skip views in initial migration, add after core schema is stable

---

## RLS Policies Required

### Authentication Tables
- **profiles**: Users can read/update own profile
- **user_roles**: Users can read own roles, ADMINs can manage all

### Master Data Tables
- **clients, staff, functions, machines, projects, locations, rate_cards**:
  - ADMIN/OFFICE: Full CRUD
  - FOREMAN: Read-only
  - CLIENT: No access

### Workflow Tables
- **timesheets, timesheet_entries, machine_usage, overtime_hours**:
  - FOREMAN: Create/update own timesheets
  - OFFICE/ADMIN: Read all, update for approval
  - CLIENT: No access

### Billing Tables
- **weekly_statements, work_orders**:
  - OFFICE/ADMIN: Full CRUD
  - FOREMAN/CLIENT: No access

### Client Portal Tables
- **client_portal_users, client_access, user_client_access**:
  - ADMIN: Full CRUD
  - OFFICE: Read-only
  - Own user: Read own data

- **kantoor.client_approvals, work-order-signatures**:
  - CLIENT: Create/read own approvals
  - OFFICE/ADMIN: Read all
  - FOREMAN: No access

### Configuration Tables
- **pdf_configuration, v_saved_emails**:
  - OFFICE/ADMIN: Full CRUD
  - FOREMAN/CLIENT: No access

### Special: Self-Registration Policies
- **profiles**: authenticated users can insert own profile during signup
- **user_roles**: authenticated users can insert own role during signup

---

## Migration Strategy

### Step 1: Create Schemas
```sql
CREATE SCHEMA IF NOT EXISTS kantoor;
GRANT USAGE ON SCHEMA kantoor TO authenticated, service_role;
```

### Step 2: Create Helper Functions
```sql
CREATE FUNCTION has_role(user_id UUID, role_name TEXT) ...
CREATE FUNCTION can_access_schema(schema_name TEXT) ...
CREATE FUNCTION get_user_portals(p_user_id UUID) ...
```

### Step 3: Create Tables (Dependency Order)
1. Tier 1 (no dependencies)
2. Tier 2 (depends on Tier 1)
3. Tier 3 (depends on Tier 2)
4. Tier 4 (depends on Tier 3)
5. Tier 5 (independent)

### Step 4: Create Indexes
- Primary keys (automatic)
- Foreign keys (automatic)
- Query optimization indexes

### Step 5: Enable RLS
```sql
ALTER TABLE table_name ENABLE ROW LEVEL SECURITY;
```

### Step 6: Create RLS Policies
- One policy per table per role
- Service role bypass for triggers

### Step 7: Grant Permissions
```sql
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA kantoor TO authenticated;
```

---

## What We're Excluding

### Legacy Tables (Not in current code)
- offline_timesheets
- archived_projects
- legacy_formats

### Optional Views (Add later if needed)
- v_offline_timesheets
- v_weekly_cost_summary
- v_zzp_hours_overview
- v_timesheet_costs
- v_overtime_hours
- v_machine_usage

### Test/Debug Tables
- All SQL files starting with CHECK_, DEBUG_, TEST_, VERIFY_
- Temp tables and dumps

### Problematic Migrations
- Any migration with auth.users triggers
- Migrations with ownership restrictions
- Old backup/restore scripts

---

## Expected Result

**Total Tables:** 22
**Total Functions:** 3
**Total Schemas:** 2 (public, kantoor)
**RLS Policies:** ~30-40 policies

**Functionality:**
✅ User registration & authentication
✅ Multi-portal routing (Foreman, Office, Client, Admin)
✅ Daily timesheet creation (Foreman)
✅ Timesheet approval workflow (Office)
✅ Weekly statement generation (Office)
✅ Work order creation & management (Office)
✅ Client portal approval workflow (Client)
✅ Rate card management (Office)
✅ Staff management (Office)
✅ PDF configuration (Office)

**NOT Included (Can Add Later):**
❌ ZZP invoicing views
❌ Dashboard aggregation views
❌ Material tracking
❌ Offline capabilities

---

## Next Steps

1. ✅ Analysis complete
2. 🔄 Create single clean migration SQL file
3. ⏳ Push to new cloud Supabase project
4. ⏳ Test registration and basic workflows
5. ⏳ Document any missing features
6. ⏳ Add views incrementally as needed

---

**Analysis Complete**
**Ready for Migration Creation**
