# Apply Weekly Statements Date Columns Patch

## 🎯 What This Fixes

This patch adds missing date columns to fix this error:
- ❌ `column weekly_statements.week_start does not exist`

## 📋 Quick Instructions

### Step 1: Open Supabase SQL Editor

1. Go to: **https://supabase.com/dashboard/project/hongpvcebredljrxtjsi**
2. Click **"SQL Editor"** in the left sidebar
3. Click **"New Query"**

### Step 2: Run the Patch

1. Open the file: `add-weekly-statements-dates.sql`
2. **Copy ALL content** (Ctrl+A, then Ctrl+C)
3. **Paste** into Supabase SQL Editor (Ctrl+V)
4. Click **"Run"** (or press Ctrl+Enter)

### Step 3: Verify Success

You should see output like:
```
✅ Added week_start column to weekly_statements
✅ Added week_end column to weekly_statements
✅ PATCH COMPLETE
```

## 🧪 Test Again

After applying this patch:

1. **Refresh the work order page** in your browser (F5)
2. The `week_start does not exist` error should be gone
3. Work orders should now load weekly statement data

## 📊 Expected Results

**✅ Success:**
- No more `week_start` or `week_end` column errors
- Work order page loads without database errors
- Weekly statement data appears (if it exists in database)

**⚠️ Note:**
- Costs may still show € 0,00 because seed data wasn't loaded
- To get real data, you'll need to load seed.sql or create test data

---

**File:** `add-weekly-statements-dates.sql`
**Dashboard:** https://supabase.com/dashboard/project/hongpvcebredljrxtjsi
