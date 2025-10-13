# 🚀 Schema Migration Execution Plan

**Datum:** 2025-10-13
**Migratie:** Schema-based Separation (Voorman & Kantoor)
**Status:** Ready to Execute
**Geschatte tijd:** 3-5 dagen

---

## 📋 Executive Summary

Deze migratie scheidt de database in 3 logische schemas:
- **`public`** - Master data (clients, projects, staff, etc.)
- **`voorman`** - Foreman-specifieke data (timesheets, entries, machines, overtime)
- **`kantoor`** - Office-specifieke data (rate_cards, statements, invoices)

**Voordelen:**
- ✅ Duidelijke logische scheiding
- ✅ Betere organisatie en onderhoud
- ✅ Schema-level security als extra laag
- ✅ 2 nieuwe tabellen toegevoegd (`weekly_statements`, `zzp_invoices`)
- ✅ Schaalbaarheid voor toekomstige groei

---

## 📁 Deliverables Overzicht

### Database Migrations (5 bestanden)
1. ✅ `20251013000000_create_schemas.sql` - Schema's aanmaken
2. ✅ `20251013000001_move_voorman_tables.sql` - Voorman tabellen migreren
3. ✅ `20251013000002_move_kantoor_tables.sql` - Kantoor tabellen + nieuwe tabellen
4. ✅ `20251013000003_create_rls_policies.sql` - RLS policies per schema
5. ✅ `20251013000004_drop_old_tables.sql` - Cleanup oude tabellen

### Documentation (4 bestanden)
1. ✅ `DATABASE-ARCHITECTURE-PROPOSAL.md` - Volledige architectuur analyse
2. ✅ `BACKUP-INSTRUCTIONS.md` - Backup en safety procedures
3. ✅ `FRONTEND-MIGRATION-GUIDE.md` - Complete frontend update guide
4. ✅ `SCHEMA-MIGRATION-EXECUTION-PLAN.md` - Dit document

### Rollback (1 bestand)
1. ✅ `supabase/migrations/rollback/20251013_rollback_schema_migration.sql` - Emergency rollback

---

## 🎯 Execution Phases

## Phase 1: Preparation & Backup (Dag 1, 2-3 uur) ⚠️ CRITICAL

### ✅ Checklist
- [ ] **BACKUP DATABASE**
  ```bash
  supabase db dump -f backup_$(date +%Y%m%d_%H%M%S).sql
  ```
- [ ] Verify backup file exists and is readable
- [ ] Document current record counts (zie BACKUP-INSTRUCTIONS.md)
- [ ] Create feature branch
  ```bash
  git checkout -b feature/schema-migration
  ```
- [ ] Notify team: database migration in progress
- [ ] Set up test environment (if available)

### 🎯 Success Criteria
- ✅ Backup file created and verified
- ✅ Pre-migration counts documented
- ✅ Team notified
- ✅ Feature branch created

---

## Phase 2: Database Migration (Dag 1-2, 4-6 uur)

### Step 2.1: Run Migration 1 - Create Schemas

```bash
# Push eerste migration
supabase db push --include-migrations 20251013000000_create_schemas.sql
```

**Verwacht resultaat:**
```
✓ voorman schema created
✓ kantoor schema created
✓ can_access_schema() function created
```

**Verificatie:**
```sql
-- Check schemas exist
SELECT schema_name FROM information_schema.schemata
WHERE schema_name IN ('voorman', 'kantoor', 'public');

-- Should return 3 rows
```

### Step 2.2: Run Migration 2 - Move Voorman Tables

```bash
supabase db push --include-migrations 20251013000001_move_voorman_tables.sql
```

**Verwacht resultaat:**
```
✓ 6 voorman tables created
✓ Data copied: timesheets (X records)
✓ Data copied: timesheet_entries (Y records)
✓ All counts match!
```

**Verificatie:**
```sql
-- Check record counts match
SELECT
    (SELECT COUNT(*) FROM public.timesheets) as old_count,
    (SELECT COUNT(*) FROM voorman.timesheets) as new_count;
-- old_count should equal new_count
```

### Step 2.3: Run Migration 3 - Move Kantoor Tables

```bash
supabase db push --include-migrations 20251013000002_move_kantoor_tables.sql
```

**Verwacht resultaat:**
```
✓ 2 kantoor tables migrated (rate_cards, saved_emails)
✓ 2 new tables created (weekly_statements, zzp_invoices)
✓ 1 supporting table created (weekly_statement_lines)
✓ Helper functions created
✓ All counts match!
```

**Verificatie:**
```sql
-- Check new tables exist
SELECT table_name FROM information_schema.tables
WHERE table_schema = 'kantoor';

-- Should return: rate_cards, saved_emails, weekly_statements, zzp_invoices, weekly_statement_lines
```

### Step 2.4: Run Migration 4 - Create RLS Policies

```bash
supabase db push --include-migrations 20251013000003_create_rls_policies.sql
```

**Verwacht resultaat:**
```
✓ RLS enabled on all tables
✓ Voorman policies: 24+ policies created
✓ Kantoor policies: 20+ policies created
```

**Verificatie:**
```sql
-- Check RLS is enabled
SELECT schemaname, tablename, rowsecurity
FROM pg_tables
WHERE schemaname IN ('voorman', 'kantoor');

-- All should have rowsecurity = true

-- Count policies
SELECT schemaname, COUNT(*) as policy_count
FROM pg_policies
WHERE schemaname IN ('voorman', 'kantoor')
GROUP BY schemaname;
```

### Step 2.5: Test RLS Policies

**Test als FOREMAN user:**
```sql
-- Set test user context (vervang met echte foreman user_id)
SET LOCAL request.jwt.claim.sub = 'foreman-user-uuid';

-- Should work: Own timesheets
SELECT * FROM voorman.timesheets LIMIT 1;

-- Should fail: Kantoor data
SELECT * FROM kantoor.rate_cards LIMIT 1;  -- ❌ RLS should block
```

**Test als OFFICE user:**
```sql
-- Set test user context (vervang met echte office user_id)
SET LOCAL request.jwt.claim.sub = 'office-user-uuid';

-- Should work: All timesheets
SELECT * FROM voorman.timesheets LIMIT 1;

-- Should work: Rate cards
SELECT * FROM kantoor.rate_cards LIMIT 1;
```

### ⚠️ STOP POINT: DO NOT DROP OLD TABLES YET!

**Waarom?**
- Frontend moet eerst worden bijgewerkt
- Old tables dienen als fallback
- Kunnen terugvallen zonder dataverlies

**Migration 5 (`drop_old_tables.sql`) wordt pas uitgevoerd na frontend update!**

### 🎯 Success Criteria Phase 2
- ✅ Alle migrations succesvol uitgevoerd
- ✅ Data counts kloppen (old = new)
- ✅ RLS policies werken correct
- ✅ Test queries lukken per role
- ✅ Geen errors in Supabase dashboard

---

## Phase 3: Frontend Update (Dag 2-4, 8-12 uur)

### Step 3.1: Types Regenereren

```bash
# Generate nieuwe types
npx supabase gen types typescript > src/integrations/supabase/types.ts

# Verify types file
cat src/integrations/supabase/types.ts | grep -E "voorman|kantoor"
```

**Verwacht:** Zie voorman en kantoor schemas in types.

### Step 3.2: Update Components - Systematic Approach

**Gebruik Find & Replace:**

1. **Find all queries:**
   ```bash
   # Search pattern
   grep -r "\.from\(['\"]" src/components src/pages
   ```

2. **Create list of files to update:**
   ```
   Voorman components (prioriteit):
   - src/components/foreman/TimesheetForm.tsx
   - src/components/foreman/TimesheetList.tsx
   - src/components/foreman/TimesheetDetail.tsx

   Kantoor components (prioriteit):
   - src/components/office/TimesheetOverview.tsx
   - src/components/office/RateCardManager.tsx
   - src/components/office/OfficeDashboard.tsx
   - src/components/office/WeeklyStatementGenerator.tsx
   - src/components/office/ZZPInvoiceManagement.tsx
   ```

3. **Update per file:**
   - Read file
   - Find all `.from('...')` calls
   - Add schema prefix
   - Update joins to use schema prefixes
   - Save and test

**Voorbeeld wijzigingen:**

```typescript
// TimesheetForm.tsx - VOOR
const { data } = await supabase
  .from('timesheets')
  .insert({ date, foreman_id, location_id });

// TimesheetForm.tsx - NA
const { data } = await supabase
  .from('voorman.timesheets')
  .insert({ date, foreman_id, location_id });

// RateCardManager.tsx - VOOR
const { data } = await supabase
  .from('rate_cards')
  .select('*');

// RateCardManager.tsx - NA
const { data } = await supabase
  .from('kantoor.rate_cards')
  .select('*');
```

### Step 3.3: Implement Nieuwe Features

**Weekly Statements (OfficeDashboard.tsx)**
```typescript
// Dashboard kan nu weekly_statements gebruiken!
const { count: statementsCount } = await supabase
  .from('kantoor.weekly_statements')
  .select('*', { count: 'exact', head: true })
  .eq('status', 'DRAFT');
```

**ZZP Invoices**
```typescript
// Nieuwe tabel beschikbaar
const { data: invoices } = await supabase
  .from('kantoor.zzp_invoices')
  .select(`
    *,
    staff:public.staff!staff_id(full_name, zzp_company_name)
  `)
  .eq('status', 'DRAFT');
```

### Step 3.4: Testing

**Test Checklist:**
- [ ] Voorman kan inloggen
- [ ] Voorman kan dagstaat maken
- [ ] Voorman kan dagstaat indienen
- [ ] Voorman ziet GEEN rate_cards (RLS test)
- [ ] Kantoor kan inloggen
- [ ] Kantoor ziet alle dagstaten
- [ ] Kantoor kan rate_cards beheren
- [ ] Kantoor kan weekly statement maken (nieuw!)
- [ ] Kantoor kan ZZP invoice maken (nieuw!)
- [ ] Geen console errors
- [ ] Geen 4xx/5xx errors in network tab

### 🎯 Success Criteria Phase 3
- ✅ Alle components bijgewerkt met schema prefixes
- ✅ Types gegenereerd en geen type errors
- ✅ Voorman app werkt volledig
- ✅ Kantoor app werkt volledig
- ✅ Nieuwe features (statements, invoices) werkend
- ✅ Geen errors in console of network
- ✅ RLS werkt correct (voorman ziet geen kantoor data)

---

## Phase 4: Final Cleanup & Deploy (Dag 4-5, 2-4 uur)

### Step 4.1: Run Final Migration - Drop Old Tables

**⚠️ ALLEEN na succesvolle frontend test!**

```bash
# Last migration - drops old tables
supabase db push --include-migrations 20251013000004_drop_old_tables.sql
```

**Verwacht resultaat:**
```
✓ Pre-drop verification passed
✓ Old voorman tables dropped from public
✓ Old kantoor tables dropped from public
✓ Final schema structure verified
```

**Verificatie:**
```sql
-- Should return 0 (tables are gone)
SELECT COUNT(*) FROM information_schema.tables
WHERE table_schema = 'public'
AND table_name IN ('timesheets', 'rate_cards');
```

### Step 4.2: Final Testing Round

**Full Integration Test:**
1. Test complete voorman workflow (create → edit → submit timesheet)
2. Test complete kantoor workflow (view → lock timesheet → create statement → create invoice)
3. Test cross-schema queries (statements with timesheets)
4. Performance test (query times should be similar or better)
5. Security test (try to access kantoor as foreman - should fail)

### Step 4.3: Documentation Update

- [ ] Update README.md met nieuwe schema structuur
- [ ] Update API documentation
- [ ] Update team wiki/Notion/Confluence
- [ ] Create migration notes for team

### Step 4.4: Git & Deploy

```bash
# Commit all changes
git add .
git commit -m "feat: Implement schema-based database separation

- Create voorman and kantoor schemas
- Migrate all tables to appropriate schemas
- Implement RLS policies per schema
- Add weekly_statements and zzp_invoices tables
- Update all frontend queries with schema prefixes
- Regenerate TypeScript types

BREAKING CHANGE: Database schema structure has changed
All Supabase queries now require schema prefixes"

# Push to remote
git push origin feature/schema-migration

# Create PR
gh pr create --title "Schema Migration: Voorman & Kantoor Separation" \
  --body "See SCHEMA-MIGRATION-EXECUTION-PLAN.md for details"

# After PR approval: merge and deploy
```

### 🎯 Success Criteria Phase 4
- ✅ Old tables dropped successfully
- ✅ Full integration tests pass
- ✅ Documentation updated
- ✅ Code merged to main
- ✅ Production deployment successful
- ✅ Zero downtime migration

---

## 📊 Rollback Procedures

### When to Rollback

**Rollback if:**
- Migration fails with data loss
- RLS policies break access
- Frontend cannot connect to new schema
- Critical bugs discovered in production
- Performance degradation >50%

**DO NOT rollback if:**
- Minor frontend bugs (fix forward instead)
- Single component issues
- Non-critical features broken

### How to Rollback

```bash
# EMERGENCY ROLLBACK
psql "your-connection-string" -f supabase/migrations/rollback/20251013_rollback_schema_migration.sql

# Verify rollback
psql "your-connection-string" -c "SELECT COUNT(*) FROM public.timesheets;"

# Revert frontend code
git revert HEAD~5..HEAD  # Revert last 5 commits (adjust as needed)

# Redeploy old version
git push origin main --force-with-lease
```

---

## ⚠️ Risk Mitigation

### High-Risk Items

| Risk | Probability | Impact | Mitigation |
|------|------------|--------|------------|
| Data loss tijdens migratie | Low | Critical | Comprehensive backup, verification checks |
| RLS policy errors | Medium | High | Extensive testing per role |
| Frontend breaks | Medium | High | Staged rollout, feature flags |
| Performance degradation | Low | Medium | Query optimization, indexing |
| Downtime | Low | High | Blue-green deployment strategy |

### Mitigation Strategies

**Data Loss Prevention:**
- Complete backup before any migration
- Verification checks after each step
- Keep old tables until frontend verified
- Rollback script ready

**Access Control Issues:**
- Test RLS with real user accounts
- Verify policies per schema
- Test matrix: foreman × voorman/kantoor × CRUD

**Frontend Integration:**
- Update components incrementally
- Test each component after update
- Use feature flags if possible
- Staged rollout (dev → staging → prod)

---

## 📞 Support & Communication

### Team Communication

**Before Migration:**
- [ ] Notify all developers
- [ ] Schedule migration window
- [ ] Prepare support channels

**During Migration:**
- [ ] Real-time updates in Slack/Teams
- [ ] Log all steps in shared doc
- [ ] Report any issues immediately

**After Migration:**
- [ ] Success announcement
- [ ] Retrospective meeting
- [ ] Update documentation

### Emergency Contacts

- **Database Admin:** [Name/Contact]
- **Lead Developer:** [Name/Contact]
- **DevOps:** [Name/Contact]
- **Product Owner:** [Name/Contact]

---

## 📈 Success Metrics

### Technical Metrics

- **Data Integrity:** 100% - All records migrated without loss
- **Query Performance:** ≤10% difference from baseline
- **Error Rate:** <0.1% in first week
- **Uptime:** 99.9%+ during migration

### Business Metrics

- **User Impact:** Zero user-facing downtime
- **Feature Availability:** 100% - All features working
- **Support Tickets:** <5 migration-related tickets
- **Time to Resolution:** <1 hour for any issues

### Post-Migration Goals

- [ ] 2 nieuwe features live (weekly_statements, zzp_invoices)
- [ ] Improved code organization (schema separation)
- [ ] Better security (schema-level isolation)
- [ ] Easier maintenance (clear boundaries)

---

## 📝 Post-Migration Tasks

### Week 1 (Monitoring Phase)
- [ ] Monitor error logs daily
- [ ] Check query performance
- [ ] Gather user feedback
- [ ] Fix any minor issues

### Week 2-4 (Optimization Phase)
- [ ] Optimize slow queries
- [ ] Add missing indexes
- [ ] Refine RLS policies if needed
- [ ] Document lessons learned

### Month 2+ (Enhancement Phase)
- [ ] Implement weekly_statements workflow
- [ ] Implement zzp_invoices workflow
- [ ] Add additional kantoor features
- [ ] Plan next enhancements

---

## ✅ Final Checklist

### Pre-Migration
- [ ] Backup created and verified
- [ ] Team notified
- [ ] Test environment ready
- [ ] Rollback plan reviewed
- [ ] All migrations reviewed

### During Migration
- [ ] Each migration step verified
- [ ] Record counts checked
- [ ] RLS policies tested
- [ ] Frontend updated and tested
- [ ] Integration tests pass

### Post-Migration
- [ ] Old tables dropped
- [ ] Production deployed
- [ ] Documentation updated
- [ ] Team trained
- [ ] Monitoring in place
- [ ] Retrospective scheduled

---

**Status:** ✅ Ready for Execution
**Confidence Level:** High (with comprehensive testing)
**Estimated Total Time:** 3-5 dagen
**Team Size:** 1-2 developers

**Last Updated:** 2025-10-13
**Version:** 1.0
