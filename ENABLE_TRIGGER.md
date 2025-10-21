# Enable Authentication Trigger - Manual Step Required

## Why This is Needed

The `on_auth_user_created` trigger is created by the migration but gets DISABLED automatically by Supabase due to table ownership restrictions. We need to manually enable it.

## Steps to Enable

### Option 1: Via Supabase Studio (RECOMMENDED)

1. Open Supabase Studio: http://127.0.0.1:54323
2. Go to **SQL Editor**
3. Copy and paste this SQL:

```sql
-- Enable the trigger
ALTER TABLE auth.users ENABLE TRIGGER on_auth_user_created;

-- Verify it's enabled
SELECT
    t.tgname as trigger_name,
    CASE t.tgenabled
        WHEN 'O' THEN 'DISABLED ❌'
        WHEN 'A' THEN 'ENABLED ✅'
        ELSE t.tgenabled::text
    END as status,
    p.proname as function_name
FROM pg_trigger t
JOIN pg_proc p ON t.tgfoid = p.oid
WHERE t.tgname = 'on_auth_user_created';
```

4. Click **Run** (or press CTRL+Enter)
5. You should see: `status = 'ENABLED ✅'`

### Option 2: Via Command Line

```bash
cd "C:\COMPASS ENG VERCEL BUILD\VOORMANAPP\build-work-flow\foremanapp"

# Create SQL file
echo "ALTER TABLE auth.users ENABLE TRIGGER on_auth_user_created;" > enable_auth_trigger.sql

# Execute it (this should work through Studio's connection)
```

## How to Test

After enabling the trigger:

1. Go to http://localhost:8082/auth
2. Click **Registreren** tab
3. Fill in:
   - Volledige naam: Test User
   - E-mailadres: test@example.com
   - Wachtwoord: (strong password)
4. Click **Account aanmaken**
5. Should succeed! ✅

## What the Trigger Does

When a new user registers:
1. ✅ Creates entry in `auth.users` (Supabase handles this)
2. ✅ Trigger fires → Creates profile in `public.profiles`
3. ✅ Trigger fires → Assigns FOREMAN role in `public.user_roles`
4. ✅ User can now login and use the app

## Troubleshooting

If registration still fails after enabling:
- Check trigger status again (might have been re-disabled)
- Check browser console for errors
- Verify RLS policies are in place
