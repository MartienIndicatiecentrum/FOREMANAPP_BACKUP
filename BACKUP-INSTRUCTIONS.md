# 🔒 Backup & Safety Instructions

**Datum:** 2025-10-13
**Migratie:** Schema-based separation (Voorman & Kantoor)

---

## ⚠️ BELANGRIJK: Voor je begint

### 1. Backup maken van de database

```bash
# Supabase CLI backup (aanbevolen)
supabase db dump -f backup_$(date +%Y%m%d_%H%M%S).sql --db-url "your-connection-string"

# Of via psql
pg_dump "your-connection-string" > backup_$(date +%Y%m%d_%H%M%S).sql
```

### 2. Test omgeving opzetten

```bash
# Link test project (als je die hebt)
supabase link --project-ref test-project

# Of test lokaal met Docker
supabase start
supabase db reset
```

### 3. Pre-migration checks

```sql
-- Check aantal records per tabel (voor verificatie later)
SELECT
    schemaname,
    tablename,
    n_live_tup as row_count
FROM pg_stat_user_tables
WHERE schemaname = 'public'
ORDER BY n_live_tup DESC;

-- Check foreign key constraints
SELECT
    tc.table_name,
    kcu.column_name,
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
    ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage AS ccu
    ON ccu.constraint_name = tc.constraint_name
WHERE tc.constraint_type = 'FOREIGN KEY'
    AND tc.table_schema = 'public';

-- Check RLS policies
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual
FROM pg_policies
WHERE schemaname = 'public';
```

---

## 🔄 Rollback Procedure

Als de migratie fout gaat:

### Methode 1: Restore backup
```bash
# Stop de applicatie eerst!

# Restore via supabase
supabase db reset --db-url "your-connection-string"
psql "your-connection-string" < backup_YYYYMMDD_HHMMSS.sql

# Verifieer data
psql "your-connection-string" -c "SELECT count(*) FROM timesheets;"
```

### Methode 2: Gebruik rollback migration
```bash
# We maken een rollback script (zie migrations/rollback/)
supabase migration down
```

---

## ✅ Post-migration checks

Na elke migratie stap:

```sql
-- 1. Verify record counts (moet gelijk zijn aan pre-migration)
SELECT
    schemaname,
    tablename,
    n_live_tup as row_count
FROM pg_stat_user_tables
WHERE schemaname IN ('public', 'voorman', 'kantoor')
ORDER BY schemaname, n_live_tup DESC;

-- 2. Test voorman queries
SELECT count(*) FROM voorman.timesheets;
SELECT count(*) FROM voorman.timesheet_entries;

-- 3. Test kantoor queries
SELECT count(*) FROM kantoor.rate_cards;

-- 4. Test RLS (als foreman user)
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claim.sub = 'foreman-user-id';
SELECT * FROM voorman.timesheets;  -- Moet alleen eigen zien
SELECT * FROM kantoor.rate_cards;  -- Moet falen

-- 5. Test RLS (als office user)
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claim.sub = 'office-user-id';
SELECT * FROM voorman.timesheets;  -- Moet alle zien
SELECT * FROM kantoor.rate_cards;  -- Moet alle zien
```

---

## 🚨 Emergency Contacts

Als er problemen zijn:
1. **Stop deployment onmiddellijk**
2. **Notificeer team**
3. **Backup restore uitvoeren**
4. **Check error logs**

---

## 📊 Success Criteria

Na volledige migratie moet dit allemaal kloppen:

- [ ] Alle record counts gelijk aan pre-migration
- [ ] Geen foreign key errors
- [ ] RLS policies werken per schema
- [ ] Voorman app werkt (alleen eigen data)
- [ ] Kantoor app werkt (alle data)
- [ ] Geen console errors
- [ ] Types zijn gegenereerd
- [ ] Tests passen

---

**Status:** ✅ Backup instructies gereed
**Volgende:** Run backup voordat je migrations uitvoert!
