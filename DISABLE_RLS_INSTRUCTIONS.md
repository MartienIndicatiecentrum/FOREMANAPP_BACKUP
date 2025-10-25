# Disable RLS on Cloud Supabase - Instructions

## ⚠️ IMPORTANT: Testing Only

This will **temporarily disable Row Level Security** on your cloud Supabase database to test the Client Portal login.

**This is for TESTING ONLY and should be re-enabled after confirming login works!**

## Option 1: Via Supabase Dashboard (Recommended)

### Steps:

1. **Open Supabase Dashboard**
   - Go to: https://supabase.com/dashboard/project/hongpvcebredljrxtjsi
   - Login if needed

2. **Navigate to SQL Editor**
   - Click on "SQL Editor" in the left sidebar
   - Click "New query"

3. **Paste and Execute**
   - Copy the SQL below and paste it into the editor
   - Click "Run" (or press Ctrl+Enter)

```sql
-- Disable RLS on all main tables
ALTER TABLE public.clients DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.locations DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.functions DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.machines DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.rate_cards DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles DISABLE ROW LEVEL SECURITY;

-- Timesheet-related tables
ALTER TABLE public.timesheets DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.timesheet_entries DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.machine_usage DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.overtime_hours DISABLE ROW LEVEL SECURITY;

-- Weekly statements and work orders
ALTER TABLE public.weekly_statements DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.work_orders DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.work_order_signatures DISABLE ROW LEVEL SECURITY;

-- Client portal tables
ALTER TABLE public.client_portal_users DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.client_access DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_client_access DISABLE ROW LEVEL SECURITY;

-- PDF configuration
ALTER TABLE public.pdf_configuration DISABLE ROW LEVEL SECURITY;

-- Verify RLS is disabled
SELECT
    schemaname,
    tablename,
    rowsecurity as rls_enabled
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;
```

4. **Verify Results**
   - You should see a table showing all tables with `rls_enabled = false`
   - Success message will appear

## Option 2: Via Direct Database Connection

If you have `psql` installed:

```bash
# Connect to database
psql "postgresql://postgres.hongpvcebredljrxtjsi:Martienenanja1!@aws-0-eu-central-1.pooler.supabase.com:5432/postgres"

# Then paste the SQL commands from Option 1
```

## After Disabling RLS

1. **Test Login Immediately**
   - Go to: http://localhost:8080/portal/login
   - Email: admin@voormanapp.demo
   - Password: Demo123456

2. **Expected Results**
   - ✅ Login should succeed
   - ✅ No more timeout errors
   - ✅ Client Portal dashboard loads
   - ✅ Work orders visible
   - ✅ User data loads correctly

3. **If Login Works**
   - This confirms RLS policies were blocking authentication
   - We can now fix the RLS policies properly
   - Then re-enable RLS with correct policies

## Re-Enable RLS Later

**IMPORTANT**: After testing and confirming login works, re-enable RLS with:

```sql
-- Enable RLS on all tables
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.functions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.machines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rate_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.timesheets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.timesheet_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.machine_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.overtime_hours ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weekly_statements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.work_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.work_order_signatures ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.client_portal_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.client_access ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_client_access ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pdf_configuration ENABLE ROW LEVEL SECURITY;
```

**Or use the script** (after we fix connection issues):
```bash
node enable_rls_cloud_direct.mjs
```

## Security Note

**⚠️ With RLS disabled, all data is accessible without restrictions!**

- Only keep RLS disabled during active testing
- Re-enable as soon as login is confirmed working
- Then we'll fix the RLS policies to allow proper access

## Next Steps After Successful Login

1. Document which tables had RLS blocking issues
2. Create proper RLS policies for:
   - `client_portal_users` - users can read their own record
   - `client_access` - users can read their own access records
   - `user_roles` - users can read their own roles
3. Test with RLS enabled and new policies
4. Verify E2E workflow still works

## Troubleshooting

**If you can't access Supabase Dashboard:**
- Verify you're logged into the correct Supabase account
- Check project ID matches: hongpvcebredljrxtjsi
- Use password reset if needed

**If SQL execution fails:**
- Make sure you're using the SQL Editor, not the Table Editor
- Verify you have admin/owner role on the project
- Try executing statements one at a time

**If login still fails after disabling RLS:**
- Check browser console for new errors
- Verify password was reset correctly (run test_login.mjs again)
- Check network tab for 400/401/403 errors
- There may be other issues besides RLS
