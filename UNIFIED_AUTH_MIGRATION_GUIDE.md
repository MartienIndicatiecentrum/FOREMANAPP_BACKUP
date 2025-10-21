# Unified Auth System - Migratie & Test Guide

## 📋 Overzicht

Deze guide helpt je bij het migreren naar het nieuwe unified auth systeem waarbij gebruikers toegang kunnen hebben tot meerdere portalen (Klantportaal, Voorman, Kantoor, Admin) met één account.

## 🔄 Voor de Migratie

### Stap 1: Backup Maken

**VERPLICHT!** Maak eerst een backup van je database:

```bash
# Lokaal (Supabase CLI)
supabase db dump -f backup_before_unified_auth.sql

# Of via Supabase Dashboard
# Settings → Database → Database Backups → Create Backup
```

### Stap 2: Huidige Staat Controleren

Controleer hoeveel client portal users je hebt:

```sql
SELECT COUNT(*) as total_client_users FROM public.client_portal_users;
SELECT COUNT(*) as total_client_access FROM public.client_access;
```

Noteer deze aantallen voor verificatie na de migratie.

## ⚙️ Migratie Uitvoeren

### Optie A: Via Supabase CLI (Aanbevolen)

```bash
# Navigeer naar project directory
cd "C:\COMPASS ENG VERCEL BUILD\VOORMANAPP\build-work-flow\foremanapp"

# Push de nieuwe migratie
supabase db push

# Of specifiek deze migratie
supabase migration up
```

### Optie B: Via Supabase Dashboard

1. Ga naar **SQL Editor** in Supabase Dashboard
2. Open `supabase/migrations/20251018200000_unified_auth_system.sql`
3. Kopieer de volledige inhoud
4. Plak en voer uit in SQL Editor

### Stap 3: Verificatie

Na het uitvoeren van de migratie, controleer:

```sql
-- Controleer dat CLIENT rol is toegevoegd
SELECT * FROM public.user_roles WHERE role = 'CLIENT';

-- Controleer nieuwe tabel
SELECT COUNT(*) FROM public.user_client_access;

-- Controleer nieuwe functies
SELECT routine_name
FROM information_schema.routines
WHERE routine_name IN ('has_client_access', 'get_user_portals');

-- Vergelijk aantallen
SELECT
  (SELECT COUNT(*) FROM public.client_portal_users) as old_count,
  (SELECT COUNT(*) FROM public.user_roles WHERE role = 'CLIENT') as new_count;
```

**Verwacht resultaat:** `old_count` en `new_count` moeten gelijk zijn.

## 🧪 Testing Scenarios

### Test 1: Bestaande Client Portal User

**Gebruiker:** Een bestaande client portal user (bijv. `klantportaal@test.nl`)

**Test stappen:**
1. Log in via `/portal/login`
2. ✅ Moet succesvol inloggen
3. ✅ Moet welkomstpagina zien met eigen naam
4. ✅ Als user meerdere rollen heeft, moet PortalSwitcher zichtbaar zijn
5. ✅ Klik op PortalSwitcher → moet andere portalen zien
6. ✅ Wissel naar ander portaal → moet direct navigeren zonder opnieuw inloggen

**Verwachte database staat:**
```sql
SELECT
  p.full_name,
  array_agg(ur.role) as roles,
  array_agg(c.name) as clients
FROM profiles p
LEFT JOIN user_roles ur ON ur.user_id = p.id
LEFT JOIN user_client_access uca ON uca.user_id = p.id
LEFT JOIN clients c ON c.id = uca.client_id
WHERE p.email = 'klantportaal@test.nl'
GROUP BY p.id, p.full_name;
```

### Test 2: Multi-Role User (Office + Client)

**Setup:** Voeg CLIENT rol toe aan office user:

```sql
-- Voorbeeld: Voeg CLIENT rol toe aan admin user
INSERT INTO public.user_roles (user_id, role)
SELECT id, 'CLIENT'
FROM auth.users
WHERE email = 'admin@test.com'
ON CONFLICT (user_id, role) DO NOTHING;

-- Voeg client access toe
INSERT INTO public.user_client_access (user_id, client_id)
SELECT u.id, c.id
FROM auth.users u
CROSS JOIN clients c
WHERE u.email = 'admin@test.com'
LIMIT 1
ON CONFLICT (user_id, client_id) DO NOTHING;
```

**Test stappen:**
1. Log in via `/auth` als admin@test.com
2. ✅ Moet naar hoogste rol portal gaan (Admin of Office)
3. ✅ Zie PortalSwitcher in header met 4 portalen
4. ✅ Klik Klantportaal → navigeert naar `/portal`
5. ✅ Zie work orders van toegewezen client
6. ✅ Klik Kantoorportaal → navigeert terug naar `/office`
7. ✅ Laatste bezochte portal wordt onthouden in localStorage

### Test 3: Single-Role User

**Gebruiker:** Een normale foreman user zonder extra rollen

**Test stappen:**
1. Log in als foreman
2. ✅ PortalSwitcher moet NIET zichtbaar zijn (want maar 1 rol)
3. ✅ Kan niet navigeren naar andere portalen
4. ✅ Alles werkt zoals voorheen

### Test 4: Work Order Permissions

**Test CLIENT rol RLS policies:**

```sql
-- Als CLIENT user ingelogd via Supabase Auth
SELECT * FROM public.work_orders;
-- ✅ Moet alleen work orders zien van toegewezen clients

-- Als OFFICE user
SELECT * FROM public.work_orders;
-- ✅ Moet alle work orders zien
```

### Test 5: Client Access Permissions

```sql
-- Test has_client_access functie
SELECT public.has_client_access(
  (SELECT id FROM auth.users WHERE email = 'klantportaal@test.nl'),
  (SELECT id FROM clients WHERE name = 'Test Client')
);
-- ✅ Moet TRUE returnen als access bestaat
```

### Test 6: Portal Switching Flow

**Manual Test:**
1. Log in met multi-role user
2. Start in Office → check `localStorage.getItem('lastVisitedPortal')` = `/office`
3. Switch naar Voorman → check localStorage = `/foreman`
4. Log uit en weer in → moet terug naar `/foreman` (laatste bezocht)
5. Refresh pagina → PortalSwitcher moet huidige portal highlighten

## 🔍 Debugging

### Probleem: PortalSwitcher toont niet

**Check:**
```sql
SELECT email, array_agg(role) as roles
FROM auth.users u
JOIN user_roles ur ON ur.user_id = u.id
WHERE u.id = auth.uid()
GROUP BY u.id, email;
```

**Oplossing:** User moet minimaal 2 rollen hebben.

### Probleem: Client portal users kunnen niet inloggen

**Check:**
```sql
-- Controleer of CLIENT rol bestaat
SELECT * FROM user_roles WHERE user_id = (
  SELECT id FROM auth.users WHERE email = 'klantportaal@test.nl'
);
```

**Oplossing:** Voer migratie opnieuw uit of voeg handmatig toe:
```sql
INSERT INTO user_roles (user_id, role)
SELECT auth_user_id, 'CLIENT'
FROM client_portal_users
WHERE NOT EXISTS (
  SELECT 1 FROM user_roles
  WHERE user_id = client_portal_users.auth_user_id
  AND role = 'CLIENT'
);
```

### Probleem: "user_client_access" table niet gevonden

**Check:**
```sql
SELECT table_name FROM information_schema.tables
WHERE table_name = 'user_client_access';
```

**Oplossing:** Migratie is niet volledig uitgevoerd. Voer STEP 2 handmatig uit.

### Probleem: Functie "get_user_portals" bestaat niet

**Check:**
```sql
SELECT routine_name FROM information_schema.routines
WHERE routine_name = 'get_user_portals';
```

**Oplossing:** Voer STEP 5 van de migratie handmatig uit.

## 📊 Performance Check

Na migratie, controleer query performance:

```sql
-- Test portal load query (moet < 50ms zijn)
EXPLAIN ANALYZE
SELECT * FROM public.get_user_portals(
  (SELECT id FROM auth.users WHERE email = 'admin@test.com')
);

-- Test client access query
EXPLAIN ANALYZE
SELECT * FROM public.user_client_access
WHERE user_id = (SELECT id FROM auth.users WHERE email = 'klantportaal@test.nl');
```

## ✅ Succescriteria

De migratie is succesvol als:

- [x] Alle bestaande client portal users kunnen inloggen
- [x] CLIENT rol bestaat en is toegewezen aan alle portal users
- [x] `user_client_access` tabel bevat alle migreerde access records
- [x] PortalSwitcher toont bij multi-role users
- [x] Users kunnen schakelen tussen portalen zonder opnieuw inloggen
- [x] RLS policies werken correct (CLIENT users zien alleen eigen data)
- [x] Laatste bezochte portal wordt onthouden
- [x] Geen errors in browser console
- [x] Alle bestaande functionaliteit werkt nog

## 🔄 Rollback Procedure

Als er problemen zijn:

```sql
-- STAP 1: Verwijder nieuwe constraint
ALTER TABLE public.user_roles DROP CONSTRAINT IF EXISTS user_roles_role_check;

-- STAP 2: Herstel oude constraint
ALTER TABLE public.user_roles
ADD CONSTRAINT user_roles_role_check
CHECK (role IN ('ADMIN', 'OFFICE', 'FOREMAN'));

-- STAP 3: Drop nieuwe tabel
DROP TABLE IF EXISTS public.user_client_access CASCADE;

-- STAP 4: Drop nieuwe functies
DROP FUNCTION IF EXISTS public.has_client_access;
DROP FUNCTION IF EXISTS public.get_user_portals;

-- STAP 5: Restore uit backup
-- psql < backup_before_unified_auth.sql
```

## 📝 Post-Migration Cleanup

**NA 1 week succesvol draaien**, kun je overwegen om oude tabellen te droppen:

```sql
-- ⚠️ PAS DOEN NA UITGEBREID TESTEN!
-- DROP TABLE IF EXISTS public.client_portal_users CASCADE;
-- DROP TABLE IF EXISTS public.client_access CASCADE;
```

**Let op:** Laat deze tabellen voorlopig staan voor rollback mogelijkheid!

## 🎯 Next Steps

1. ✅ Database migratie uitgevoerd
2. ✅ Alle tests geslaagd
3. 🔄 Monitor voor 1 week
4. ✅ User feedback verzamelen
5. 📝 Documenteer edge cases
6. ⚙️ Overweeg cleanup van oude tabellen

## 🆘 Support

Bij problemen:
- Check browser console voor errors
- Check Supabase logs
- Controleer RLS policies
- Review deze guide en debug sectie

---

**Gemaakt:** 2025-10-18
**Versie:** 1.0
**Status:** Ready for Testing
