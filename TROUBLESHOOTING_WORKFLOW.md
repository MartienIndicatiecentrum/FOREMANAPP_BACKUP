# Workflow Troubleshooting Guide

## Problem Summary

Test workflow hangs at "1. Test Project Setup" step when trying to query the `projects` table.

## Investigation Results

### ✅ What's Working

1. **Database is healthy**
   - RLS is enabled on projects table
   - All RLS policies exist and are syntactically correct
   - `has_role()` function exists and works
   - Direct PostgreSQL queries (via migrations) complete instantly
   - Table has 2 rows, proper indexes, no locks

2. **RLS Policies Confirmed**
   - SELECT: `Users can view projects` with `USING: true` (allows everyone!)
   - INSERT: Allows all authenticated users
   - UPDATE: OFFICE/ADMIN only
   - DELETE: ADMIN only
   - Additional role-based SELECT policies exist but shouldn't block due to OR logic

### ❌ What's Failing

**App-level SELECT queries timeout** even though identical queries work fine from migrations.

**Key Difference**:
- **Migrations**: Direct PostgreSQL access ✅ Fast (< 100ms)
- **App queries**: Through Supabase PostgREST API ❌ Timeout (> 3-15 seconds)

## Root Cause Analysis

### 5+ Potential Causes Identified

1. **PostgREST API layer overhead** (Confidence: 75%)
   - API adds processing time that direct DB access doesn't have
   - Multiple RLS policy evaluation in PostgREST might compound delays

2. **Network latency to Supabase cloud** (Confidence: 65%)
   - Round-trip time to cloud instance could be slow
   - 3-second timeout too aggressive for cloud queries

3. **Auth token not properly attached** (Confidence: 55%)
   - Supabase client might not be sending JWT correctly
   - Would cause RLS to evaluate as unauthenticated

4. **CORS preflight delays** (Confidence: 40%)
   - Browser OPTIONS requests adding overhead before actual query
   - Could compound with API processing time

5. **Client-side configuration issue** (Confidence: 45%)
   - Supabase client might be misconfigured
   - Auth persistence or token refresh issues

6. **Browser extensions/DevTools interfering** (Confidence: 30%)
   - Could be blocking or throttling requests
   - Security extensions might block API calls

7. **Multiple RLS policy evaluation overhead** (Confidence: 35%)
   - 7 policies on projects table (1 main + 6 role-based)
   - Even though DB test was fast, PostgREST might handle differently

## Solution 1: IMPLEMENTED ✅

**Increased timeout + Detailed error logging**

### Changes Made

1. ✅ Increased timeout from 3s → 15s for all queries
2. ✅ Added comprehensive Supabase error logging:
   - Error message
   - Error code
   - Error details
   - Error hint
   - HTTP status code
3. ✅ Added timing measurements (elapsed time in ms)
4. ✅ Added timestamps for query start times
5. ✅ Better console output for diagnostics

### What This Will Reveal

- **If query completes in 3-15 seconds**: Network/API latency issue
- **If query still times out**: Connectivity or auth issue
- **If error appears**: Will see actual Supabase error code/message
- **Timing data**: Will show exactly where delays occur

### Testing Instructions

1. Open the app in browser
2. Open browser DevTools (F12) → Console tab
3. Navigate to Test Mode
4. Click "Run Complete Workflow"
5. **Watch console logs carefully**

### What to Look For

```
🧪 [project] Starting SELECT query at: <timestamp>
🧪 [project] Waiting for database response (15s timeout)...

// CASE 1: Success
🧪 [project] Query completed in XXX ms
🧪 [project] ✅ Found existing test project: <id>

// CASE 2: Supabase Error
🧪 [project] ❌ Supabase error: {
  message: "...",
  code: "...",
  details: "...",
  hint: "...",
  statusCode: XXX
}

// CASE 3: Timeout
🧪 [project] ⏱️ TIMEOUT: Query did not complete within 15 seconds
🧪 [project] This indicates PostgREST API or network issue
```

## Solution 2: Test Direct API Call (if Solution 1 doesn't work)

If Solution 1 still times out, test direct fetch() to PostgREST API:

```typescript
// Add this to browser console:
const testDirectAPI = async () => {
  const url = import.meta.env.VITE_SUPABASE_URL + '/rest/v1/projects?select=id,name&limit=1';
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

  const response = await fetch(url, {
    headers: {
      'apikey': key,
      'Authorization': `Bearer ${key}`
    }
  });

  console.log('Status:', response.status);
  console.log('Data:', await response.json());
};

testDirectAPI();
```

This will isolate if the issue is in:
- Supabase client library
- API endpoint itself
- Network connectivity

## Solution 3: Simplify RLS Policies (if needed)

If Solution 1 reveals slow policy evaluation, clean up redundant policies:

### Current Policies (7 total)
1. `projects_admin_office_manage` (ALL) - ADMIN/OFFICE
2. `Users can delete projects` (DELETE) - ADMIN
3. `Users can insert projects` (INSERT) - All authenticated
4. `Users can view projects` (SELECT) - **USING: true (everyone!)**
5. `projects_foreman_read` (SELECT) - FOREMAN ← Redundant
6. `projects_office_read` (SELECT) - OFFICE/ADMIN ← Redundant
7. `Users can update projects` (UPDATE) - OFFICE/ADMIN

### Cleanup Strategy

Since policy #4 (`Users can view projects` with `USING: true`) allows EVERYONE to SELECT, policies #5 and #6 are redundant and could be removed.

**Migration to apply** (if needed):
```sql
-- Remove redundant SELECT policies
DROP POLICY IF EXISTS "projects_foreman_read" ON public.projects;
DROP POLICY IF EXISTS "projects_office_read" ON public.projects;

-- Keep only the permissive one
-- "Users can view projects" with USING: true
```

## Next Steps

### Immediate Actions

1. **Test Solution 1** (already implemented)
   - Run workflow with new logging
   - Observe console output
   - Report findings

2. **If still timing out**:
   - Test direct API call (Solution 2)
   - Check network tab in DevTools for actual HTTP requests
   - Look for CORS errors or failed requests

3. **If slow but completes**:
   - Consider implementing Solution 3 (remove redundant policies)
   - Investigate network latency
   - Consider using edge functions for faster response

### Questions to Answer

1. Does the query actually complete now with 15s timeout?
2. How long does it take? (Check elapsed time in logs)
3. What's the actual error if it fails? (Check error object in logs)
4. Are HTTP requests even reaching Supabase? (Check Network tab)

## Expected Outcomes

### Best Case
Query completes in 3-10 seconds → Network latency issue → Consider optimization

### Medium Case
Query completes in 10-15 seconds → PostgREST API overhead → Simplify policies

### Worst Case
Query still times out → Connectivity or auth issue → Test direct API call

## Additional Diagnostics

### Check Network Tab
1. Open DevTools → Network tab
2. Filter by "Fetch/XHR"
3. Run workflow
4. Look for requests to `supabase.co` domain
5. Check:
   - Request status (200, 401, 403, 504?)
   - Request headers (Authorization present?)
   - Response time
   - Response body

### Check Supabase Dashboard
1. Go to Supabase project dashboard
2. Check "API" section for endpoint health
3. Check "Auth" section for active sessions
4. Check "Database" → "Roles" for user permissions

---

**Status**: Solution 1 implemented and ready for testing.
**Next**: Run workflow and observe detailed console logs to identify exact failure point.
