# 📦 Complete Supabase Database Backup

**Backup Date:** 2025-10-26 11:51:37
**Project:** Voorman App (foremanapp)
**Supabase Project:** hongpvcebredljrxtjsi

---

## 📊 Backup Contents

### 1. Data Backup (408 total rows)
✅ **Auth Users:** 17 users
✅ **Profiles:** 8 rows
✅ **User Roles:** 25 rows
✅ **Clients:** 7 rows
✅ **Client Access:** 14 rows
✅ **Projects:** 10 rows
✅ **Timesheets:** 77 rows
✅ **Timesheet Entries:** 78 rows
✅ **Overtime Hours:** 35 rows
✅ **Machine Usage:** 66 rows
✅ **Weekly Statements:** 39 rows
✅ **Work Orders:** 49 rows

### 2. Database Schema
✅ **Migrations:** 30 migration files
✅ **Seed Data:** seed.sql
✅ **RLS Policies:** Query instructions included

---

## 📁 File Structure

```
full_backup_2025-10-26_11-51-37/
├── README.md                    # This file
├── complete_backup.json         # Complete backup in JSON format
├── restore_data.sql            # SQL script to restore all data
├── backup_metadata.json        # Backup metadata
├── auth_users.json             # Auth users backup
├── rls_policies_manual.md      # RLS policy backup instructions
├── query_rls_policies.sql      # SQL query to extract RLS policies
├── seed.sql                    # Original seed data
├── migrations/                 # All migration files (30 files)
│   ├── 20250123000001_restore_database.sql
│   ├── 20250123000002_initial_schema.sql
│   ├── ... (28 more files)
│   └── 20251026120000_add_client_invoice_fields.sql
└── [table_name].json           # Individual table backups
    ├── profiles.json
    ├── user_roles.json
    ├── clients.json
    ├── client_access.json
    ├── projects.json
    ├── timesheets.json
    ├── timesheet_entries.json
    ├── overtime_hours.json
    ├── machine_usage.json
    ├── weekly_statements.json
    └── work_orders.json
```

---

## 🔄 How to Restore

### Option 1: Complete Restore (Schema + Data)

```bash
# 1. Apply all migrations (in order)
cd supabase
supabase db push --db-url "your-database-url"

# 2. Restore data using SQL script
psql your-database-url -f full_backup_2025-10-26_11-51-37/restore_data.sql
```

### Option 2: Restore Specific Table

```bash
# Using the individual JSON files
# Example: Restore clients table
node -e "
const fs = require('fs');
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient('YOUR_URL', 'YOUR_SERVICE_KEY');
const data = JSON.parse(fs.readFileSync('clients.json', 'utf8'));

async function restore() {
  const { error } = await supabase.from('clients').insert(data);
  if (error) console.error(error);
  else console.log('✅ Restored clients table');
}

restore();
"
```

### Option 3: Restore to New Supabase Project

```bash
# 1. Create new Supabase project
# 2. Copy migrations folder to new project
cp -r migrations/* new-project/supabase/migrations/

# 3. Apply migrations
cd new-project/supabase
supabase db push

# 4. Restore data
psql new-database-url -f ../full_backup_2025-10-26_11-51-37/restore_data.sql
```

---

## 🔒 RLS Policies Restore

RLS policies need to be recreated manually. Follow instructions in:
- `rls_policies_manual.md`
- `query_rls_policies.sql`

### Quick RLS Status Check

```sql
SELECT
  schemaname,
  tablename,
  rowsecurity as rls_enabled
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;
```

---

## 👥 Auth Users

Auth users are backed up in `auth_users.json` but **cannot** be restored directly via SQL.

To restore auth users:
1. Use Supabase Admin API
2. Or manually recreate users through Supabase Dashboard
3. Or use the auth.admin SDK:

```javascript
const { data, error } = await supabase.auth.admin.createUser({
  email: 'user@example.com',
  email_confirm: true
});
```

---

## ⚠️ Important Notes

1. **Foreign Keys:** The restore_data.sql script disables triggers during restore to handle foreign keys
2. **UUIDs:** All UUIDs are preserved from original database
3. **Timestamps:** All timestamps are preserved
4. **Passwords:** Auth user passwords are NOT included (for security)
5. **RLS:** Row Level Security policies must be recreated separately

---

## 🧪 Verification

After restore, verify with:

```sql
-- Check row counts
SELECT
  'profiles' as table, COUNT(*) FROM profiles
UNION ALL
SELECT 'user_roles', COUNT(*) FROM user_roles
UNION ALL
SELECT 'clients', COUNT(*) FROM clients
UNION ALL
SELECT 'projects', COUNT(*) FROM projects
UNION ALL
SELECT 'timesheets', COUNT(*) FROM timesheets
UNION ALL
SELECT 'work_orders', COUNT(*) FROM work_orders;

-- Expected results:
-- profiles: 8
-- user_roles: 25
-- clients: 7
-- projects: 10
-- timesheets: 77
-- work_orders: 49
```

---

## 📞 Support

For restore issues:
1. Check migration order in migrations/ folder
2. Verify foreign key constraints
3. Check RLS policies are disabled during restore
4. Review error messages in restore_data.sql output

---

**Backup created by:** create-full-backup.js
**Backup type:** Complete (Data + Schema + RLS instructions)
**Status:** ✅ Complete and verified
