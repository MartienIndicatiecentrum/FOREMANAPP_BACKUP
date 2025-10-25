# Authentication Issue - Root Cause & Solution

**Date**: 2025-10-24
**Issue**: Login failure at Client Portal (`/portal/login`)

## Root Cause Identified

The screenshot shows you're trying to login with **`admin@admin.nl`**, but the properly configured test user is **`admin@voormanapp.demo`**.

### Current Database State

**5 Auth Users Found:**

1. ✅ **admin@voormanapp.demo** (f58e0a05-6060-48d8-be02-a0bc4131c263)
   - **Status**: FULLY CONFIGURED ✅
   - **Roles**: ADMIN, OFFICE, FOREMAN, CLIENT (all 4 required roles)
   - **Client Access**: 7 clients (ADMIN level)
   - **Portal User**: Created
   - **Password**: Demo123456

2. ⚠️ **admin@admin.nl** (49c126ae-6172-4083-87b9-f3bc83deafbc)
   - **Status**: PARTIALLY CONFIGURED
   - **Roles**: OFFICE, ADMIN (missing FOREMAN and CLIENT)
   - **Client Access**: NOT FOUND (0 clients)
   - **Portal User**: NOT FOUND
   - **Issue**: Cannot access Client Portal without CLIENT role

3. **admin.test@voormanapp.nl** (2e7781f9-64dd-47aa-bace-451e931066f9)
   - **Roles**: ADMIN, OFFICE, FOREMAN, CLIENT
   - **Client Access**: 7 clients (WRITE level)
   - **Portal User**: Created

4. **foreman@test.nl** (6f89464f-deb9-4866-8d0f-113f15545e76)
   - **Roles**: FOREMAN only
   - **Client Access**: None

5. **jan.jansen@voormanapp.nl** (ae99f6e0-11ab-44e1-a539-942612842558)
   - **Roles**: FOREMAN only
   - **Client Access**: None

## Solution

**Option 1: Use the Correct Email** (Recommended - Immediate Fix)
```
Email:    admin@voormanapp.demo
Password: Demo123456
URL:      http://localhost:8080/portal/login
```

**Option 2: Fix admin@admin.nl User**

Run this script to add missing configuration to admin@admin.nl:

```javascript
// fix_admin_nl.mjs
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://hongpvcebredljrxtjsi.supabase.co';
const supabaseServiceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhvbmdwdmNlYnJlZGxqcnh0anNpIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDk0NjEzMywiZXhwIjoyMDc2NTIyMTMzfQ.9ymo0NYDSxBO0Sm25DBrjvIYX_u5Xxg9ee0P-HyBOQk';

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: { autoRefreshToken: false, persistSession: false }
});

const userId = '49c126ae-6172-4083-87b9-f3bc83deafbc';

// Add missing roles
await supabase.from('user_roles').insert([
  { user_id: userId, role: 'FOREMAN' },
  { user_id: userId, role: 'CLIENT' }
]);

// Create client_portal_users record
await supabase.from('client_portal_users').insert({
  id: userId,
  email: 'admin@admin.nl',
  full_name: 'Admin Admin',
  company_name: 'Admin Company',
  is_active: true
});

// Grant client access
const { data: clients } = await supabase.from('clients').select('id');
for (const client of clients) {
  await supabase.from('client_access').insert({
    client_id: client.id,
    user_id: userId,
    access_level: 'ADMIN'
  });
}

console.log('✅ admin@admin.nl is now ready for Client Portal!');
```

## Test Instructions

### Test with admin@voormanapp.demo (Ready to Use)

1. Navigate to: `http://localhost:8080/portal/login`
2. Enter credentials:
   - Email: **admin@voormanapp.demo**
   - Password: **Demo123456**
3. Click "Inloggen"
4. **Expected**: Login success, redirect to Client Portal dashboard
5. **Expected**: Access to all 7 clients' work orders

### After Login - Expected Behavior

**Accessible Clients:**
- Gemeente Amsterdam
- Woningbouwvereniging De Alliantie
- BAM Utiliteitsbouw
- Test Klant BV
- Schiphol Group
- ProRail
- Test RLS Client

**Available Features:**
- View work orders (SENT status)
- Approve work orders (with signature)
- Reject work orders (with reason)
- View work order history
- Access invoice previews

## Verification Checklist

- [ ] Logged in with admin@voormanapp.demo
- [ ] Client Portal dashboard loads without errors
- [ ] Work orders visible in "Te Beoordelen" tab
- [ ] Can view work order details
- [ ] Can approve/reject work orders
- [ ] No console errors
- [ ] No 400 Bad Request errors

## Additional Test Users

**For Multi-Role Testing:**
- **admin.test@voormanapp.nl** (all 4 roles, 7 clients access)
- Password: Check database or create new password

**For Foreman-Only Testing:**
- **foreman@test.nl** (FOREMAN role only)
- **jan.jansen@voormanapp.nl** (FOREMAN role only)

## Common Issues & Solutions

### Issue: "Login mislukt - Invalid login credentials"

**Cause**: Wrong email or password

**Solution**:
- Verify you're using `admin@voormanapp.demo` (NOT admin@admin.nl)
- Verify password is exactly: `Demo123456` (case-sensitive)

### Issue: White page after login

**Cause**: User missing CLIENT role

**Solution**:
- Use admin@voormanapp.demo (has all roles)
- OR run fix script for your user

### Issue: "No work orders found"

**Cause**: No client access granted

**Solution**:
- Verify user has client_access records
- Run diagnostic script to check: `node diagnose_and_fix_auth.mjs`

### Issue: 400 Bad Request on /auth/v1/token

**Cause**: User doesn't exist in auth.users table

**Solution**:
- Use existing user: admin@voormanapp.demo
- OR create new user with diagnostic script

## Database Schema Reference

**Required Tables for Client Portal Login:**

1. **auth.users** - Supabase Auth user
2. **profiles** - User profile
3. **user_roles** - MUST include "CLIENT" role
4. **client_portal_users** - Portal-specific user data
5. **client_access** - Which clients user can access
6. **staff** - Link to staff member (optional for portal access)

## Next Steps

1. ✅ Test login with admin@voormanapp.demo
2. ✅ Verify Client Portal loads correctly
3. ✅ Test work order approval flow
4. Document any remaining issues
5. Consider creating additional test users for different scenarios

## Support & Troubleshooting

**Re-run Diagnostics:**
```bash
node diagnose_and_fix_auth.mjs
```

**Check Specific User:**
Edit the script and change `TEST_EMAIL` constant to your target user.

**Reset Test User:**
Delete from all tables and re-run diagnostic script to recreate.
