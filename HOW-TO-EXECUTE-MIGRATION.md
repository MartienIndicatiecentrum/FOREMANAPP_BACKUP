# 🚀 How To Execute Migration - Dashboard Method

**Tijd:** 5-10 minuten
**Methode:** Supabase Dashboard SQL Editor
**Status:** CLI heeft network issues, gebruik Dashboard als alternatief

---

## ✅ Stap 1: Open Supabase Dashboard

1. **Open je browser**
2. **Ga naar je Supabase project SQL Editor:**
   ```
   https://supabase.com/dashboard/project/vqypzyhqgszgzbhwhitz/sql/new
   ```
3. Je ziet een leeg SQL Editor scherm

---

## ✅ Stap 2: Open het SQL Bestand

1. **Open in je editor:**
   ```
   C:\COMPASS ENG VERCEL BUILD\VOORMANAPP\build-work-flow\foremanapp\EXECUTE_THIS_IN_DASHBOARD.sql
   ```

2. **Selecteer ALLES** (Ctrl+A)

3. **Kopieer** (Ctrl+C)

---

## ✅ Stap 3: Plak en Voer Uit

1. **Ga terug naar Supabase Dashboard**

2. **Plak de SQL** in de editor (Ctrl+V)

3. **Click de groene "Run" knop** (rechtsonder)

4. **Wacht 5-10 seconden** terwijl het script draait

---

## ✅ Stap 4: Verifieer Output

Je zou moeten zien in de "Results" sectie:

```
========================================
CURRENT DATABASE STATE
========================================
Voorman schema:
  - Tables: [aantal]
  - Timesheets: [aantal records]

Kantoor schema:
  - Tables: [aantal]
  - Rate cards: [aantal records]
========================================

[... meer output ...]

========================================
MIGRATION REPAIR COMPLETE!
========================================

Results:
  ✓ Schemas created: 2 / 2
  ✓ Voorman tables: [aantal]
  ✓ Kantoor tables: [aantal]
  ✓ Voorman RLS policies: [aantal]
  ✓ Kantoor RLS policies: [aantal]

NEXT STEPS:
  1. Update frontend with schema prefixes
  2. Follow FRONTEND-MIGRATION-GUIDE.md
  3. Test with FOREMAN and OFFICE roles
  4. Review old public.* tables before dropping

========================================
```

---

## ✅ Stap 5: Verifieer Schema's Bestaan

In dezelfde SQL Editor, voer dit uit om te verifiëren:

```sql
-- Check schemas
SELECT schema_name
FROM information_schema.schemata
WHERE schema_name IN ('public', 'voorman', 'kantoor')
ORDER BY schema_name;

-- Check voorman tables
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'voorman'
ORDER BY table_name;

-- Check kantoor tables
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'kantoor'
ORDER BY table_name;

-- Check data counts
SELECT
    'voorman.timesheets' as table_name,
    COUNT(*) as record_count
FROM voorman.timesheets
UNION ALL
SELECT
    'kantoor.rate_cards',
    COUNT(*)
FROM kantoor.rate_cards;
```

**Verwacht resultaat:**
- 3 schemas: `kantoor`, `public`, `voorman`
- Voorman tables: 6+ tabellen (timesheets, timesheet_entries, etc.)
- Kantoor tables: 2+ tabellen (rate_cards, saved_emails, etc.)
- Data counts: Should match old public tables

---

## ✅ Stap 6: Test RLS Policies

Om te verifiëren dat RLS policies werken:

```sql
-- Check RLS is enabled
SELECT
    schemaname,
    tablename,
    rowsecurity
FROM pg_tables
WHERE schemaname IN ('voorman', 'kantoor')
ORDER BY schemaname, tablename;

-- Check policies exist
SELECT
    schemaname,
    tablename,
    policyname
FROM pg_policies
WHERE schemaname IN ('voorman', 'kantoor')
ORDER BY schemaname, tablename, policyname;
```

**Verwacht:**
- Alle tabellen hebben `rowsecurity = true`
- Minimaal 2-3 policies per tabel

---

## ⚠️ Troubleshooting

### Issue: "relation does not exist"

**Betekenis:** Tabellen zijn niet aangemaakt

**Oplossing:**
1. Check of migration 20251013000000_create_schemas.sql is gedraaid
2. Check of voorman/kantoor tables zijn aangemaakt
3. Mogelijk moeten eerst de table creation migrations draaien

### Issue: "policy already exists"

**Betekenis:** Policies zijn al aangemaakt

**Oplossing:** Dit is OK! Het script is idempotent. Ga door.

### Issue: "function does not exist: get_my_staff_id"

**Betekenis:** Helper functions ontbreken

**Oplossing:**
```sql
-- Check if function exists
SELECT routine_name
FROM information_schema.routines
WHERE routine_schema = 'public'
AND routine_name = 'get_my_staff_id';
```

Als het ontbreekt, moet je eerst de oude migrations draaien.

---

## 📊 Wat Gebeurt Er?

### Dit script doet:

1. **Zorgt dat schemas bestaan** (`voorman`, `kantoor`)
2. **Grant permissions** aan authenticated users
3. **Check huidige state** (hoeveel tabellen, hoeveel data)
4. **Enable RLS** op alle bestaande tabellen
5. **Create essential policies** voor voorman.timesheets en kantoor.rate_cards
6. **Verify alles werkt** en toon resultaat

### Dit script doet NIET:

- ❌ Geen oude tabellen droppen (veilig!)
- ❌ Geen data wijzigen (alleen RLS policies)
- ❌ Geen breaking changes

---

## ✅ Success Criteria

Na succesvol uitvoeren:

- [x] **2 schemas exist** (voorman, kantoor)
- [x] **Voorman tables exist** (timesheets, timesheet_entries, etc.)
- [x] **Kantoor tables exist** (rate_cards, saved_emails, etc.)
- [x] **RLS is enabled** op alle tabellen
- [x] **Policies exist** voor beide schemas
- [x] **No errors** in output

---

## 🎯 Volgende Stappen

### Na succesvolle migratie:

1. **Open:** `FRONTEND-MIGRATION-GUIDE.md`

2. **Update frontend components** met schema prefixes:
   ```typescript
   // Voor
   .from('timesheets')

   // Na
   .from('voorman.timesheets')
   ```

3. **Regenerate types:**
   ```bash
   npx supabase gen types typescript > src/integrations/supabase/types.ts
   ```

4. **Test per component** (zie guide voor details)

5. **Deploy** na succesvolle tests

---

## 📞 Hulp Nodig?

Als je vast loopt:
1. Check de output voor error messages
2. Run verification queries (Stap 5)
3. Check MIGRATION-STATUS-REPORT.md voor meer context
4. Supabase heeft logging in Dashboard > Logs

---

**Geschatte tijd:** 5-10 minuten voor database
**Volgende fase:** Frontend updates (2-3 dagen)
**Status na deze stap:** Database schema separation compleet ✓
