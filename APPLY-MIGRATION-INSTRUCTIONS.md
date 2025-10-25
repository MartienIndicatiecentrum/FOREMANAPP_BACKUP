# Apply Missing Columns Migration

## 🎯 What This Fixes

This migration adds missing columns that are causing these errors:
- ❌ `column timesheet_entries.zzp does not exist`
- ❌ `column work_orders.total_costs does not exist`

## 📋 Step-by-Step Instructions

### Step 1: Open Supabase SQL Editor

1. Go to your Supabase dashboard:
   **https://supabase.com/dashboard/project/hongpvcebredljrxtjsi**

2. Click **"SQL Editor"** in the left sidebar

3. Click **"New Query"** button

### Step 2: Copy and Run the Migration

1. Open the file: `add-missing-columns.sql`

2. **Select ALL content** (Ctrl+A)

3. **Copy** (Ctrl+C)

4. Go back to Supabase SQL Editor

5. **Paste** the entire SQL script (Ctrl+V)

6. Click **"Run"** button (or press Ctrl+Enter)

### Step 3: Verify Success

You should see output messages like:
```
✅ Added zzp column to timesheet_entries
✅ Added total_costs column to work_orders
✅ Added total_hours column to work_orders
... (more success messages)
✅ MIGRATION COMPLETE
```

At the bottom, you should see two verification tables showing the columns that were added.

## 🧪 Step 4: Test the Foreman Portal

1. Make sure your dev server is running:
   ```bash
   npm run dev
   ```

2. Open: http://localhost:5173/auth

3. Log in with test credentials:
   - **Email:** `jan.jansen@voormanapp.nl`
   - **Password:** `Test1234!`

4. Navigate to the **Foreman portal**

5. Check the **"Overzicht"** (Overview) tab

### Expected Result:

✅ **SUCCESS**: You should now see the timesheets without errors!

❌ **STILL NO DATA**: If you still see "Nog geen dagstaten" (no timesheets), the seed data isn't loaded. We'll need to apply seed.sql next.

## ⚠️ If You See Errors

If the migration fails with errors, take a screenshot of the error message and share it. Common issues:

- **Permission denied**: You might need service_role key instead of anon key
- **Table doesn't exist**: Need to run the full migration first
- **Syntax error**: Copy-paste issue, try again

## 🔄 Next Steps

After running this migration:

1. Test the portal (see Step 4 above)
2. Report back:
   - ✅ "Data appears!" → We're done!
   - ❌ "Still no data" → We need to load seed.sql
   - ❌ "Different error" → Share the new error message

---

**Quick Reference:**
- Migration file: `add-missing-columns.sql`
- Test user: `jan.jansen@voormanapp.nl` / `Test1234!`
- Dashboard: https://supabase.com/dashboard/project/hongpvcebredljrxtjsi
