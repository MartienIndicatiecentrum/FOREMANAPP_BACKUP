# RLS Testing Instructions

## ⚠️ WARNING
Disabling RLS removes all security restrictions on your database tables. Only do this in development/testing environments!

## Step 1: Disable RLS for Testing

### Option A: Using Supabase Dashboard (Recommended)

1. Open your Supabase dashboard:
   https://supabase.com/dashboard/project/hongpvcebredljrxtjsi

2. Click **SQL Editor** in the left sidebar

3. Click **New Query**

4. Copy the entire contents of `disable-rls-testing.sql`

5. Paste into the SQL Editor

6. Click **Run** (or press Ctrl+Enter)

7. Check the output - you should see a success message and a table showing all tables with `rls_enabled = false`

### Option B: Using psql (Command Line)

```bash
# Using the DATABASE_URL from .env
psql postgresql://postgres.hongpvcebredljrxtjsi:Martienenanja1!@aws-0-eu-central-1.pooler.supabase.com:6543/postgres -f disable-rls-testing.sql
```

## Step 2: Test Your Application

1. Start your dev server:
   ```bash
   npm run dev
   ```

2. Log in with the test user:
   - Email: `jan.jansen@voormanapp.nl`
   - Password: `Test1234!`

3. Navigate to the Foreman portal

4. Check if mock data now appears in the timesheet list

## Step 3: Analyze Results

### If data appears:
- **Root cause:** RLS policies were blocking access
- **Next step:** Fix RLS policies to allow proper access
- **Keep RLS disabled** until policies are fixed

### If data still doesn't appear:
- **Root cause:** Seed data is not in the cloud database
- **Next step:** Load seed.sql into cloud database
- **You can re-enable RLS** since it wasn't the issue

## Step 4: Re-enable RLS (After Testing)

### Option A: Using Supabase Dashboard

1. Open SQL Editor in Supabase dashboard

2. Copy the entire contents of `enable-rls-testing.sql`

3. Paste into the SQL Editor

4. Click **Run**

5. Verify tables show `rls_enabled = true`

### Option B: Using psql

```bash
psql postgresql://postgres.hongpvcebredljrxtjsi:Martienenanja1!@aws-0-eu-central-1.pooler.supabase.com:6543/postgres -f enable-rls-testing.sql
```

## Quick Reference

| File | Purpose |
|------|---------|
| `disable-rls-testing.sql` | Disables RLS on all tables |
| `enable-rls-testing.sql` | Re-enables RLS on all tables |
| `setup-foreman-test-user.mjs` | Creates test user (already run ✅) |

## Test User Credentials

```
Email:    jan.jansen@voormanapp.nl
Password: Test1234!
Role:     FOREMAN
```

## Security Notes

- ⚠️ Never disable RLS in production
- ⚠️ Always re-enable RLS after testing
- ⚠️ RLS policies protect your data from unauthorized access
- ⚠️ With RLS disabled, all users can access all data
