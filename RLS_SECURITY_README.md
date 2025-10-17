# RLS Security Configuration - VoormanApp

## Current Status: 🧪 DEVELOPMENT MODE

The database is currently configured with **development-friendly RLS policies** to enable test workflows.

## What This Means

### Projects Table (`public.projects`)

| Operation | Current Access | Production Access |
|-----------|---------------|------------------|
| **SELECT** | ✅ All authenticated users | ✅ All authenticated users |
| **INSERT** | 🧪 All authenticated users | ⚠️ OFFICE/ADMIN only |
| **UPDATE** | ✅ OFFICE/ADMIN only | ✅ OFFICE/ADMIN only |
| **DELETE** | ✅ ADMIN only | ✅ ADMIN only |

### Why INSERT is Open in Development

The test workflow (`test-workflow-runner.ts`) needs to create projects automatically. In development, this is safe because:
- ✅ Only test accounts exist (`*@voormanapp.test`)
- ✅ UPDATE/DELETE remain secure
- ✅ Production deployment requires explicit migration

## 🚀 Deploying to Production

**IMPORTANT**: Before deploying to production, you MUST run this migration:

```bash
# Option 1: Apply the production-ready migration (recommended)
npx supabase db push

# The system will apply:
# 20251017120001_production_rls_projects.sql
```

This will:
1. ✅ Lock down INSERT to OFFICE/ADMIN only
2. ✅ Keep UPDATE/DELETE secure
3. ✅ Maintain SELECT for all users (read-only)

### Manual Production Lock-Down

If you prefer to manually lock down, run this SQL:

```sql
-- Lock down project creation to OFFICE/ADMIN only
DROP POLICY IF EXISTS "Users can insert projects" ON public.projects;

CREATE POLICY "Users can insert projects" ON public.projects
FOR INSERT
WITH CHECK (
    public.has_role(auth.uid(), 'OFFICE')
    OR public.has_role(auth.uid(), 'ADMIN')
);
```

## Security Checklist Before Production

- [ ] Remove all test accounts (`*@voormanapp.test`)
- [ ] Run production RLS migration (`20251017120001_production_rls_projects.sql`)
- [ ] Verify INSERT is locked to OFFICE/ADMIN
- [ ] Test with production user roles
- [ ] Document RLS policies in production runbook
- [ ] Set up monitoring for RLS policy violations

## How It Works

### Development Detection

The system auto-detects development mode by checking for test accounts:

```sql
SELECT EXISTS (
    SELECT 1 FROM auth.users
    WHERE email LIKE '%@voormanapp.test%'
       OR email LIKE '%test%'
)
```

If test accounts exist → Development mode → INSERT is open

### Current Policy Structure

```sql
-- SELECT: All authenticated users (always)
CREATE POLICY "Users can view projects" ON public.projects
FOR SELECT
USING (true);

-- INSERT: All authenticated (DEV), OFFICE/ADMIN (PROD)
CREATE POLICY "Users can insert projects" ON public.projects
FOR INSERT
WITH CHECK (
    auth.uid() IS NOT NULL  -- DEV: All authenticated
    -- PROD: Replace with role check
);

-- UPDATE: OFFICE/ADMIN only (always secure)
CREATE POLICY "Users can update projects" ON public.projects
FOR UPDATE
USING (
    public.has_role(auth.uid(), 'OFFICE')
    OR public.has_role(auth.uid(), 'ADMIN')
);

-- DELETE: ADMIN only (always secure)
CREATE POLICY "Users can delete projects" ON public.projects
FOR DELETE
USING (
    public.has_role(auth.uid(), 'ADMIN')
);
```

## Testing RLS Policies

### Verify Current Policies

```sql
-- List all policies on projects table
SELECT
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual,
    with_check
FROM pg_policies
WHERE tablename = 'projects'
ORDER BY cmd, policyname;
```

### Test as Different Roles

```sql
-- Set role to test
SET LOCAL ROLE authenticated;

-- Try operations
SELECT * FROM public.projects LIMIT 1;  -- Should work
INSERT INTO public.projects (...) VALUES (...);  -- Should work in DEV
UPDATE public.projects SET name = 'test' WHERE id = '...';  -- Should fail if not OFFICE/ADMIN
DELETE FROM public.projects WHERE id = '...';  -- Should fail if not ADMIN
```

## Related Files

- `supabase/migrations/20251017121000_smart_dev_rls_projects.sql` - Current development-friendly RLS
- `supabase/migrations/20251017120001_production_rls_projects.sql` - Production-ready lock-down
- `src/lib/test-workflow-runner.ts` - Test workflow that needs INSERT access
- `TEST_MODE_README.md` - Test mode documentation

## Support

If you have questions about RLS configuration or need help with production deployment:
1. Check this README
2. Review the migration files
3. Test RLS policies with `pg_policies` queries
4. Contact the development team

---

**Remember**: Security in layers. RLS is one layer. Always combine with:
- ✅ Application-level validation
- ✅ API authorization checks
- ✅ Network security (VPC, firewall)
- ✅ Audit logging
- ✅ Regular security reviews
