# Manual Migration Instructions for overtime_hours Table

## Problem
Cloud Supabase database is missing the `overtime_hours` table, causing the error:
```
Could not find the 'confirmed_at' column of 'overtime_hours' in the schema cache
```

**Note:** The error message is misleading - it's looking for `confirmed` (not `confirmed_at`), but the real issue is that the entire table doesn't exist.

## Solution: Apply Migration Manually

### Step 1: Open Supabase SQL Editor

1. Go to: https://supabase.com/dashboard/project/hongpvcebredljrxtjsi/sql/new
2. Or navigate to: **Your Project → SQL Editor → New Query**

### Step 2: Copy Migration SQL

Copy the entire contents of this file:
```
supabase/migrations/20250125000001_create_overtime_hours_table.sql
```

The SQL creates the `overtime_hours` table with these columns:
- `id` (UUID, PRIMARY KEY)
- `timesheet_id` (UUID, FK to timesheets)
- `timesheet_entry_id` (UUID, FK to timesheet_entries)
- `overtime_type` (TEXT: 'weekdag' | 'zaterdag' | 'zondag' | 'feestdag')
- `day` (TEXT: Ma, Di, Wo, Do, Vr, Za, Zo)
- `hours` (NUMERIC)
- `minutes` (INTEGER)
- `qty_hours` (NUMERIC)
- `qty_days` (NUMERIC)
- `notes` (TEXT)
- **`confirmed` (BOOLEAN)** ← This is what the code uses (NOT confirmed_at!)
- `created_at` (TIMESTAMPTZ)
- `updated_at` (TIMESTAMPTZ)

### Step 3: Execute SQL

1. Paste the SQL into the SQL Editor
2. Click **"Run"** or press `Ctrl+Enter`
3. Wait for confirmation message: "Success. No rows returned"

### Step 4: Verify Table Creation

Run this query to verify:
```sql
SELECT column_name, data_type
FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = 'overtime_hours'
ORDER BY ordinal_position;
```

You should see all columns listed above, including `confirmed` (BOOLEAN).

### Step 5: Regenerate TypeScript Types

After successful migration:

```bash
npm run supabase:types
```

Or manually:
```bash
supabase gen types typescript --project-id hongpvcebredljrxtjsi > src/integrations/supabase/types.ts
```

### Step 6: Test Timesheet Save

1. Go to your application: https://bouwapp-foreman.netlify.app/foreman
2. Try creating a new timesheet with overtime hours
3. The error should be resolved

---

## Alternative: Supabase CLI Method (if you can link)

If you can successfully link your Supabase CLI to cloud:

```bash
supabase db push
```

This will apply all pending migrations.

---

## Verification Checklist

- [ ] SQL executed successfully in Dashboard
- [ ] Table `overtime_hours` exists in cloud database
- [ ] Column `confirmed` exists (BOOLEAN)
- [ ] Column `confirmed_at` does NOT exist
- [ ] TypeScript types regenerated
- [ ] Timesheet save functionality tested

---

## Contact

If you encounter issues, check:
1. Supabase Dashboard → Database → Tables → Look for `overtime_hours`
2. Supabase Dashboard → Database → Replication → Check for any errors
