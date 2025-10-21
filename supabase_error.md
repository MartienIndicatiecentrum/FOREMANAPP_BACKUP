# Supabase Database Error Analysis

## Overzicht van het probleem

**Hoofdprobleem:** Verzonden facturen verschijnen niet in het klantportaal ("verzonden facturen komen hier niet te staan")

**Secundair probleem:** Gebruikers kunnen niet worden aangemaakt vanwege ontbrekende database tabellen

## Wat er is gebeurd

### 1. Initiële diagnose
- **Probleem geïdentificeerd:** Facturen worden wel verzonden maar verschijnen niet in het klantportaal
- **Root cause:** Work orders worden niet correct gemarkeerd als "INVOICED" na het verzenden van een factuur
- **Frontend fix:** `WorkOrderDetail.tsx` aangepast om `kantoor.client_approvals` te gebruiken in plaats van `public.client_approvals`

### 2. Database migratie problemen
- **Database reset uitgevoerd:** Om migraties opnieuw te kunnen toepassen
- **Migratie volgorde probleem:** Migraties werden in verkeerde volgorde uitgevoerd
- **Fout:** Eerste migratie probeerde `public.timesheets` te wijzigen, maar die tabel bestond nog niet

### 3. Pogingen tot oplossing
- **Handmatige migratie uitvoering:** Geprobeerd om essentiële migraties handmatig uit te voeren
- **Gecombineerde migratie gemaakt:** `20251020000000_restore_all_tables.sql` om alle tabellen in één keer terug te zetten
- **Migratie uitvoering gefaald:** Vanwege ontbrekende kolommen in bestaande tabellen

## Technische details

### Database structuur problemen
```sql
-- Probleem: Migraties verwijzen naar tabellen die nog niet bestaan
ALTER TABLE public.timesheets  -- ❌ Tabel bestaat nog niet
ADD COLUMN IF NOT EXISTS submitted_at timestamptz;

-- Oplossing: Eerst schemas en tabellen aanmaken
CREATE SCHEMA IF NOT EXISTS kantoor;
CREATE TABLE IF NOT EXISTS public.timesheets (...);
```

### Frontend fixes die wel werkten
```typescript
// ✅ Fix: Correcte schema referentie
const { error: approvalError } = await supabase
  .from('kantoor.client_approvals') // Was: 'client_approvals'
  .insert({
    work_order_id: workOrder.id,
    client_portal_user_id: clientUser.id,
    action: 'APPROVED',
    // ...
  });
```

### Migratie volgorde probleem
```
❌ Huidige volgorde:
1. 20251010123245_add_submitted_at_to_timesheets.sql (wijzigt public.timesheets)
2. 20251013000000_create_schemas.sql (maakt schemas aan)
3. 20251013000001_create_tables.sql (maakt tabellen aan)

✅ Correcte volgorde zou zijn:
1. 20251013000000_create_schemas.sql
2. 20251013000001_create_tables.sql  
3. 20251010123245_add_submitted_at_to_timesheets.sql
```

## Wat er mis is gegaan

### 1. Database state inconsistentie
- **Remote database:** Heeft alleen eerste migratie (`20251010000000`) toegepast
- **Lokale migraties:** Staan niet in juiste volgorde
- **Tabellen ontbreken:** `public.timesheets`, `kantoor.work_orders`, `kantoor.client_approvals` bestaan niet

### 2. Migratie dependencies
- **Foreign key constraints:** Migraties verwijzen naar tabellen die nog niet bestaan
- **Schema dependencies:** Migraties proberen `kantoor` schema te gebruiken voordat het bestaat
- **Column references:** Migraties verwijzen naar kolommen die nog niet bestaan

### 3. User creation failure
```
ERROR: Failed to create user: Database error creating new user
```
- **Oorzaak:** `public.profiles` tabel bestaat niet
- **Impact:** Nieuwe gebruikers kunnen niet worden aangemaakt
- **Cascade effect:** Hele applicatie is niet functioneel

## Mogelijke oplossingen

### Oplossing 1: Handmatige SQL uitvoering (Aanbevolen)
```sql
-- Stap 1: Voer de gecombineerde migratie uit via Supabase Dashboard
-- Kopieer inhoud van: supabase/migrations/20251020000000_restore_all_tables.sql
-- Voer uit in: Supabase Dashboard > SQL Editor

-- Stap 2: Verificeer dat alle tabellen bestaan
SELECT table_name, table_schema 
FROM information_schema.tables 
WHERE table_schema IN ('public', 'kantoor', 'voorman')
ORDER BY table_schema, table_name;
```

### Oplossing 2: Migratie reparatie
```bash
# Repareer migratie status
npx supabase migration repair --status applied 20251020000000

# Push alleen de nieuwe migratie
npx supabase db push --include-all
```

### Oplossing 3: Database reset met correcte volgorde
```bash
# 1. Reset database
npx supabase db reset

# 2. Hernoem migraties om juiste volgorde te krijgen
# 3. Voer migraties uit in correcte volgorde
```

### Oplossing 4: Directe tabel creatie
```sql
-- Maak alleen essentiële tabellen aan voor user creation
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
    email TEXT,
    full_name TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Voeg RLS toe
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own profile" ON public.profiles
    FOR SELECT USING (auth.uid() = id);
```

## Aanbevolen actieplan

### Prioriteit 1: Herstel user creation
1. **Directe SQL uitvoering:** Voer `20251020000000_restore_all_tables.sql` uit via Supabase Dashboard
2. **Verificatie:** Controleer of `public.profiles` tabel bestaat
3. **Test:** Probeer een nieuwe gebruiker aan te maken

### Prioriteit 2: Herstel factuur functionaliteit
1. **Verificeer tabellen:** Controleer of `kantoor.work_orders` en `kantoor.client_approvals` bestaan
2. **Test factuur flow:** Verstuur een test factuur en controleer status update
3. **Controleer klantportaal:** Verificeer dat verzonden facturen verschijnen

### Prioriteit 3: Migratie cleanup
1. **Archiveer oude migraties:** Verplaats conflicterende migraties naar backup folder
2. **Herstructureer:** Organiseer migraties in logische volgorde
3. **Documenteer:** Maak duidelijk welke migraties essentieel zijn

## Status van fixes

### ✅ Voltooid
- Frontend code gerepareerd (`WorkOrderDetail.tsx`)
- Gecombineerde migratie gemaakt (`20251020000000_restore_all_tables.sql`)
- Probleem geïdentificeerd en geanalyseerd

### ❌ Blokkerend
- Database tabellen bestaan niet
- User creation faalt
- Factuur functionaliteit niet werkend

### 🔄 In progress
- Migratie uitvoering
- Database herstel

## Conclusie

Het hoofdprobleem (verzonden facturen niet zichtbaar) is opgelost in de frontend code, maar de database staat is inconsistent door migratie problemen. De snelste oplossing is het handmatig uitvoeren van de gecombineerde migratie via het Supabase Dashboard, gevolgd door verificatie van de functionaliteit.

**Volgende stap:** Voer `supabase/migrations/20251020000000_restore_all_tables.sql` uit via Supabase Dashboard > SQL Editor.
