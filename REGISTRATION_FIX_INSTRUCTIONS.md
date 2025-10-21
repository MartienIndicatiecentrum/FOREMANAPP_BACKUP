# Registration Fix - Complete Instructions

## Problem
Registration fails with "Database error saving new user" because RLS (Row Level Security) policies block authenticated users from creating their own profile and role.

## Solution
The fix has 2 parts:

### Part 1: Add RLS Policies (YOU MUST DO THIS FIRST) ✅

**Open your Supabase Dashboard:**
1. Go to: https://supabase.com/dashboard/project/[your-project-id]/sql/new
2. Copy and paste the following SQL:

```sql
-- Allow authenticated users to insert their OWN profile during signup
CREATE POLICY IF NOT EXISTS "Authenticated users can insert own profile during signup"
  ON public.profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- Allow authenticated users to insert their OWN role during signup
CREATE POLICY IF NOT EXISTS "Authenticated users can insert own role during signup"
  ON public.user_roles
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Verify the policies were created
SELECT
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd
FROM pg_policies
WHERE tablename IN ('profiles', 'user_roles')
  AND policyname LIKE '%Authenticated users can insert own%'
ORDER BY tablename, policyname;
```

3. Click **RUN** (or press CTRL+Enter)
4. You should see 2 rows in the results showing the policies were created

### Part 2: Code Changes (ALREADY DONE) ✅

The client-side code has been updated to:
- Create profile after successful `auth.signUp()`
- Create user_roles entry with default "FOREMAN" role
- Use `upsert()` instead of `insert()` to prevent duplicate key errors
- Show clear error messages with details

## Testing

**After running the SQL above:**

1. Open your app: http://localhost:8082/auth
2. Click **Registreren** tab
3. Fill in:
   - **Volledige naam**: Test Gebruiker
   - **E-mailadres**: nieuwtest@example.com (use a NEW email address)
   - **Wachtwoord**: Test123456!
4. Click **Account aanmaken**

**Expected result:**
- Success toast: "Account aangemaakt - Je kunt nu inloggen met je gegevens."
- You can now login with the credentials

**If it still fails:**
- Open browser DevTools Console (F12)
- Check for error messages
- Share the error message for further debugging

## What Changed

### Before
- Tried to use database trigger on `auth.users`
- Trigger couldn't be enabled due to Supabase security restrictions
- No RLS policies for authenticated users to self-register

### After
- Client-side profile/role creation (more reliable)
- RLS policies allow authenticated users to create their own data
- Better error messages for debugging
- Upsert prevents duplicate key errors

## Files Modified

1. `src/hooks/useAuth.tsx:369-442` - Updated signUp function
2. `RUN_THIS_IN_SUPABASE_STUDIO.sql` - SQL to run in dashboard
3. `supabase/migrations/20251020120000_allow_authenticated_user_self_registration.sql` - For future local setups

## Troubleshooting

### Error: "Database error: new row violates row-level security policy"
- The RLS policies haven't been added yet
- Run the SQL in Supabase Studio (Part 1 above)

### Error: "duplicate key value violates unique constraint"
- Email already registered
- Try a different email address
- Or check `auth.users` table to see if user exists

### Error: "User already registered"
- Email is already in use
- Use a different email for testing
