# Cloud Secrets Setup - Supabase Edge Functions

**Problem:** Edge Functions deployed to cloud Supabase don't have access to your local `.env` file.

**Solution:** Configure secrets in cloud Supabase separately.

## Why This Is Needed

Your `.env` file contains:
```env
VITE_SUPABASE_URL=https://hongpvcebredljrxtjsi.supabase.co  # CLOUD
```

This means your frontend connects to **cloud Supabase**, but the Mailjet credentials in `.env` only exist **locally**. When the Edge Function runs in the cloud, it has no access to these credentials.

## Current Configuration Status

✅ **Local Secrets:** Configured via `supabase secrets list` (works for local development)
❌ **Cloud Secrets:** Not yet configured (causes email send failures)

## Option A: Set Cloud Secrets via Supabase Dashboard

### Step 1: Access Supabase Dashboard
1. Go to: https://supabase.com/dashboard/project/hongpvcebredljrxtjsi
2. Navigate to: **Settings** → **Edge Functions** → **Secrets**

### Step 2: Add Secrets
Click **"Add new secret"** for each:

| Secret Name | Value |
|-------------|-------|
| `MAILJET_API_KEY` | `529fdc69bff98099fa3d4f50cf3501d4` |
| `MAILJET_SECRET_KEY` | `37b3f89a8cd31f16815961b90aab63b7` |
| `MAILJET_FROM_EMAIL` | `martienstrik@hotmail.com` |
| `MAILJET_FROM_NAME` | `Martien Strik` |

### Step 3: Redeploy Edge Function
After adding secrets, redeploy the function:
```bash
supabase functions deploy send-invoice-mailjet
```

## Option B: Set Cloud Secrets via CLI

### Prerequisites
```bash
# Login to Supabase (if not already logged in)
supabase login

# Link to your cloud project
supabase link --project-ref hongpvcebredljrxtjsi
```

### Set Secrets
```bash
# Set Mailjet credentials
supabase secrets set --project-ref hongpvcebredljrxtjsi \
  MAILJET_API_KEY="529fdc69bff98099fa3d4f50cf3501d4"

supabase secrets set --project-ref hongpvcebredljrxtjsi \
  MAILJET_SECRET_KEY="37b3f89a8cd31f16815961b90aab63b7"

supabase secrets set --project-ref hongpvcebredljrxtjsi \
  MAILJET_FROM_EMAIL="martienstrik@hotmail.com"

supabase secrets set --project-ref hongpvcebredljrxtjsi \
  MAILJET_FROM_NAME="Martien Strik"
```

### Verify Secrets
```bash
supabase secrets list --project-ref hongpvcebredljrxtjsi
```

### Redeploy Function
```bash
supabase functions deploy send-invoice-mailjet --project-ref hongpvcebredljrxtjsi
```

## After Cloud Secrets Are Set

### Switch Back to Edge Function Mode

Edit `.env`:
```env
# Change from:
VITE_EMAIL_PROVIDER=mailjet-direct

# Back to:
VITE_EMAIL_PROVIDER=edge-function
```

Restart dev server:
```bash
npm run dev
```

## Troubleshooting

### Test Edge Function Directly

Using curl:
```bash
curl -i --location --request POST \
  'https://hongpvcebredljrxtjsi.supabase.co/functions/v1/send-invoice-mailjet' \
  --header 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjA5NDYxMzMsImV4cCI6MjA3NjUyMjEzM30.gSYJDKQlKAteZpk5myjWPUAI5dXniCryGWUY-f7rEAo' \
  --header 'Content-Type: application/json' \
  --data '{
    "workOrderId": "test-id",
    "customerEmail": "martienstrik@hotmail.com",
    "invoiceNumber": "FACT-2025-TEST"
  }'
```

### Check Edge Function Logs

Via Supabase Dashboard:
1. Go to: **Edge Functions** → **send-invoice-mailjet** → **Logs**
2. Look for error messages about missing secrets

### Common Errors

**Error:** `Mailjet API credentials not configured`
- **Cause:** Secrets not set in cloud
- **Fix:** Follow Option A or B above

**Error:** `Failed to send email: Unauthorized`
- **Cause:** Invalid Mailjet credentials
- **Fix:** Verify API keys are correct in Mailjet dashboard

**Error:** `Edge Function timeout after 30 seconds`
- **Cause:** Function not deployed or network issues
- **Fix:** Check function deployment status and network connectivity

## Local Development vs Production

### Local Development (Current Setup)
```env
VITE_EMAIL_PROVIDER=mailjet-direct  # Direct from frontend
VITE_MAILJET_API_KEY=...            # From .env file
```

**Pros:**
- ✅ Fast testing
- ✅ No Edge Function deployment needed
- ✅ Works immediately

**Cons:**
- ❌ Exposes API keys in frontend (DEV ONLY)
- ❌ Not production-ready

### Production (Recommended)
```env
VITE_EMAIL_PROVIDER=edge-function  # Via secure Edge Function
# No API keys in .env (they're in cloud secrets)
```

**Pros:**
- ✅ Secure (API keys never exposed to frontend)
- ✅ Production-ready
- ✅ Scalable

**Cons:**
- ❌ Requires cloud secret configuration
- ❌ Slightly slower (extra network hop)

## Summary

1. **Current State:** Using `mailjet-direct` for quick testing
2. **Production State:** Need to configure cloud secrets and switch to `edge-function`
3. **Action Required:** Follow Option A or B above to set cloud secrets
4. **After Setup:** Change `.env` back to `VITE_EMAIL_PROVIDER=edge-function`

## Additional Resources

- [Supabase Edge Functions Secrets](https://supabase.com/docs/guides/functions/secrets)
- [Mailjet API Documentation](https://dev.mailjet.com/)
- [Project Documentation](./MAILJET_IMPLEMENTATION.md)
