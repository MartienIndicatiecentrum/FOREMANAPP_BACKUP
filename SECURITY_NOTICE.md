# 🚨 CRITICAL SECURITY NOTICE - Credential Exposure

**Date**: 2025-10-16
**Severity**: CRITICAL
**Status**: REMEDIATION IN PROGRESS

## Issue Summary

The `.env.vars` file containing **sensitive Supabase credentials and API keys** was accidentally committed to git history. This file has now been removed from git tracking, but the credentials were exposed and **MUST be rotated immediately**.

## Exposed Credentials

The following credentials were exposed in git history:

### 1. Supabase Service Role Key (CRITICAL)
- **Variable**: `VITE_SUPABASE_SERVICE_ROLE_KEY`
- **Exposed Value**: `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZxeXB6eWhxZ3N6Z3piaHdoaXR6Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDA3OTUyNywiZXhwIjoyMDc1NjU1NTI3fQ.fIwvUIkQLM7SKTZ3Icx0zJo8VRN1yXruKcQPXJ5Aio8`
- **Impact**: Full admin access to Supabase database (bypass all RLS policies)
- **Action Required**: **ROTATE IMMEDIATELY** via Supabase Dashboard

### 2. Supabase CLI Access Token
- **Variable**: `VITE_SUPABASE_ACCESS_TOKEN`
- **Exposed Value**: `sbp_48ddaa18cf7eb03220b501db0ae97fd256b52687`
- **Impact**: CLI access to Supabase project
- **Action Required**: Revoke and regenerate via Supabase Dashboard

### 3. Resend API Key
- **Variable**: `Resend_email`
- **Exposed Value**: `re_jYfrvvwE_6acwD886dLnjaffmbKVrbYk4`
- **Impact**: Unauthorized email sending, potential quota abuse
- **Action Required**: Revoke and regenerate via Resend Dashboard

### 4. Supabase Anon Key (Lower Priority)
- **Variable**: `VITE_SUPABASE_ANON_KEY`
- **Impact**: Lower risk (designed for client-side use, protected by RLS)
- **Action Required**: Rotate as a precaution

## Immediate Actions Required

### Step 1: Rotate Supabase Service Role Key (URGENT)
1. Go to [Supabase Dashboard](https://supabase.com/dashboard/project/vqypzyhqgszgzbhwhitz/settings/api)
2. Navigate to: Settings → API → Service Role Key
3. Click "Generate new key" or "Rotate key"
4. Update `.env.vars` locally with new key
5. Update environment variables in Vercel/deployment platform
6. **DO NOT** commit the new key to git

### Step 2: Revoke CLI Access Token
1. Go to [Supabase Dashboard](https://supabase.com/dashboard/account/tokens)
2. Revoke token: `sbp_48ddaa18cf7eb03220b501db0ae97fd256b52687`
3. Generate new CLI access token
4. Update `.env.vars` locally with new token
5. Update CI/CD pipelines if using CLI token

### Step 3: Rotate Resend API Key
1. Go to [Resend Dashboard](https://resend.com/api-keys)
2. Delete API key: `re_jYfrvvwE_6acwD886dLnjaffmbKVrbYk4`
3. Generate new API key
4. Update `.env.vars` locally with new key
5. Update deployment platform environment variables

### Step 4: Update Deployment Environment Variables
After rotating all credentials, update them in your deployment platform:

**Vercel:**
```bash
# Go to: https://vercel.com/your-project/settings/environment-variables
# Update all exposed variables with new values
```

**Or via Vercel CLI:**
```bash
vercel env rm VITE_SUPABASE_SERVICE_ROLE_KEY production
vercel env add VITE_SUPABASE_SERVICE_ROLE_KEY production
# Repeat for all exposed credentials
```

### Step 5: Monitor for Unauthorized Access
1. Check Supabase logs for suspicious activity:
   - Go to: Supabase Dashboard → Logs → API Logs
   - Filter by date range: 2025-10-10 to present
   - Look for unusual queries, unauthorized access, or service_role usage
2. Check Resend logs for unauthorized email sends
3. Review database audit logs for any unauthorized modifications

## Remediation Completed

- [x] Removed `.env.vars` from git tracking (`git rm --cached .env.vars`)
- [x] Created `.env.example` template for future reference
- [x] Added `.env.vars` to `.gitignore` (was already present)
- [x] Documented security incident and rotation requirements
- [ ] **USER ACTION REQUIRED**: Rotate all exposed credentials (see steps above)
- [ ] **USER ACTION REQUIRED**: Update Vercel environment variables
- [ ] **USER ACTION REQUIRED**: Monitor logs for unauthorized access
- [ ] **USER ACTION REQUIRED**: Verify no suspicious activity occurred

## Prevention Measures

To prevent future credential exposure:

1. **Always use `.env.example` templates** - Never commit actual credentials
2. **Use Vercel environment variables** - Configure secrets in platform, not code
3. **Enable pre-commit hooks** - Install git hooks to prevent committing sensitive files
4. **Regular security audits** - Review git history and environment variable usage
5. **Principle of least privilege** - Use anon key for client-side, service role only server-side

## Git History Cleanup (Optional)

The credentials are still in git history. To completely remove them:

### Option 1: BFG Repo Cleaner (Recommended)
```bash
# Install BFG: https://rtyley.github.io/bfg-repo-cleaner/
# Download bfg.jar

# Create backup first
git clone --mirror <repo-url> repo-backup.git

# Remove .env.vars from all commits
java -jar bfg.jar --delete-files .env.vars

# Clean up and force push
git reflog expire --expire=now --all
git gc --prune=now --aggressive
git push --force
```

### Option 2: Git Filter-Branch (Built-in)
```bash
# WARNING: This rewrites git history - coordinate with team
git filter-branch --force --index-filter \
  "git rm --cached --ignore-unmatch .env.vars" \
  --prune-empty --tag-name-filter cat -- --all

git push --force --all
```

**⚠️ WARNING**: Rewriting git history will affect all collaborators. Coordinate with team before running these commands.

## Contact

If you discover any unauthorized access or suspicious activity, immediately:
1. Rotate all credentials
2. Review Supabase audit logs
3. Check for unauthorized database modifications
4. Document findings in incident report

## References

- [Supabase Security Best Practices](https://supabase.com/docs/guides/platform/going-into-prod#security)
- [OWASP Credential Management](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html)
- [GitHub: Removing Sensitive Data](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository)
