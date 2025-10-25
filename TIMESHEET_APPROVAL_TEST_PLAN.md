# Test Plan: Uitgebreide Dagstaat Goedkeuring

## Voorbereidingen

### 1. Migration Toepassen (Als nog niet gedaan)

Volg de instructies in `APPLY_OVERTIME_MIGRATION_CLOUD.md`

### 2. Types Check

```bash
# Verifieer dat types.ts is bijgewerkt
grep "overtime_hours" src/integrations/supabase/types.ts

# Zou overtime_hours tabel definitie moeten tonen
```

### 3. Start Development Server

```bash
npm run dev
```

## Test Scenario 1: Dagstaat met Alleen Reguliere Uren

### Doel
Verifieer dat de basis functionaliteit nog steeds werkt zonder overuren/machines.

### Stappen
1. Login als Voorman
2. Maak een nieuwe dagstaat met 1 medewerker
3. Vul alleen reguliere uren in (bijv. 8.00u)
4. Submit de dagstaat
5. Login als Kantoor gebruiker
6. Ga naar Dagstaat Goedkeuring pagina

### Verwachte Resultaten
✅ Medewerker naam zichtbaar
✅ Functie zichtbaar
✅ Uurloon zichtbaar (bijv. "Uurloon: €45.00/u")
✅ Reguliere uren: 8.00u
✅ Kosten reguliere uren: €360.00
✅ Totaal overzicht toont:
   - Reguliere uren: 8.00u → €360.00
   - Overuren: 0.00u → €0.00
   - Machines: €0.00
   - Totaal: €360.00

## Test Scenario 2: Dagstaat met Overuren

### Voorbereidingen
Zorg dat je dagstaat overuren data heeft in `overtime_hours` tabel:

```sql
-- Voorbeeld: Insert overuren voor test
INSERT INTO public.overtime_hours (
  timesheet_id,
  timesheet_entry_id,
  overtime_type,
  day,
  qty_hours,
  confirmed
) VALUES (
  'your-timesheet-id',
  'your-entry-id',
  'weekdag',
  'Ma',
  2.50,
  true
);
```

### Stappen
1. Open goedkeuringspagina voor dagstaat met overuren
2. Scroll naar medewerker sectie

### Verwachte Resultaten
✅ Oranje "Overuren Details" sectie zichtbaar
✅ Per overuren regel:
   - Dag (Ma, Di, etc.)
   - Type (Weekdag 150%, Zaterdag 175%, etc.)
   - Aantal uren (bijv. 2.50u)
   - Kosten (bijv. €168.75 bij €45/u × 1.5 × 2.5u)
✅ Totaal overuren sectie:
   - Totaal overuren: €168.75 (voorbeeld)
✅ Kosten overzicht toont:
   - Overuren: 2.50u → €168.75

## Test Scenario 3: Dagstaat met Machines

### Voorbereidingen
Zorg dat je dagstaat machine data heeft in `machine_usage` tabel:

```sql
-- Voorbeeld: Insert machine usage voor test
INSERT INTO public.machine_usage (
  timesheet_id,
  timesheet_entry_id,
  machine_id,
  qty_hours,
  qty_days,
  notes
) VALUES (
  'your-timesheet-id',
  'your-entry-id',
  'your-machine-id',
  4.50,  -- 4.5 uur
  0,
  'Graafmachine gebruikt'
);
```

### Stappen
1. Open goedkeuringspagina voor dagstaat met machines
2. Scroll naar medewerker sectie

### Verwachte Resultaten
✅ Blauwe "Machines & Materieel" sectie zichtbaar
✅ Per machine regel:
   - Machine naam (bijv. "Graafmachine")
   - Hoeveelheid + tarief (bijv. "4.50 uur × €50.00/u")
   - Kosten (bijv. €225.00)
✅ Totaal machines sectie:
   - Totaal machines: €225.00
✅ Kosten overzicht toont:
   - Machines: €225.00

## Test Scenario 4: Complete Dagstaat (Alles Tegelijk)

### Doel
Verifieer dat alle componenten samen werken.

### Test Data
- 1 medewerker
- 8.00u reguliere uren (€45/u = €360)
- 2.50u overuren weekdag (€45 × 1.5 × 2.5 = €168.75)
- 4.50u graafmachine (€50 × 4.5 = €225)

### Verwachte Eindtotaal
- Reguliere uren: €360.00
- Overuren: €168.75
- Machines: €225.00
- **Totaal: €753.75**

### Validatie Checklist
- [ ] Alle bedragen kloppen
- [ ] Percentages correct toegepast (150%, 175%, 200%)
- [ ] Machine tarieven uit rate_cards (of fallback €50/u)
- [ ] Totalen optellen correct
- [ ] UI is leesbaar en overzichtelijk

## Test Scenario 5: Rate Cards Hiërarchie

### Doel
Verifieer dat rate cards correct worden toegepast: PROJECT > CLIENT > GLOBAL

### Voorbereidingen

```sql
-- Maak test rate cards
INSERT INTO public.rate_cards (machine_id, rate_hour, scope, project_id)
VALUES ('your-machine-id', 75.00, 'GLOBAL', NULL);

INSERT INTO public.rate_cards (machine_id, rate_hour, scope, client_id)
VALUES ('your-machine-id', 65.00, 'CLIENT', 'your-client-id');

INSERT INTO public.rate_cards (machine_id, rate_hour, scope, project_id)
VALUES ('your-machine-id', 85.00, 'PROJECT', 'your-project-id');
```

### Verwachte Resultaten
✅ Machine gebruikt PROJECT rate (€85/u), niet CLIENT (€65) of GLOBAL (€75)
✅ Als geen PROJECT rate: gebruik CLIENT rate
✅ Als geen CLIENT rate: gebruik GLOBAL rate
✅ Als geen rate cards: gebruik fallback (€50/u of €400/dag)

## Browser DevTools Check

### Console Errors
Open Chrome DevTools (F12) → Console tab

✅ Geen errors over "overtime_hours table not found"
✅ Geen errors over "confirmed column not found"
✅ Geen errors over "rate_cards access denied"

### Network Tab
Open Chrome DevTools → Network tab → Filter: Fetch/XHR

✅ Query voor overtime_hours succesvol (200 OK)
✅ Query voor machine_usage succesvol (200 OK)
✅ Query voor rate_cards succesvol (200 OK)

### Response Data
Klik op query response → Preview tab

✅ overtime_hours response bevat:
   - overtime_type
   - day
   - qty_hours
   - confirmed
✅ machine_usage response bevat:
   - machines (name, unit)
   - rate_card (rate_hour, rate_day)

## Edge Cases

### Test 1: Geen Overuren
- Dagstaat zonder overtime_hours records
- Overuren sectie moet **niet** zichtbaar zijn
- Totaal overuren: 0.00u → €0.00

### Test 2: Geen Machines
- Dagstaat zonder machine_usage records
- Machines sectie moet **niet** zichtbaar zijn
- Totaal machines: €0.00

### Test 3: Medewerker zonder Uurloon
- Staff record met hourly_rate = NULL
- Reguliere uren tonen, maar kosten = €0.00
- Waarschuwing tonen? (optioneel)

### Test 4: Machine zonder Rate Card
- Machine zonder rate_cards record
- Fallback tarief gebruiken (€50/u of €400/dag)
- Tarief tonen als "€50.00/u (standaard)"

## Rollback Plan

Als er iets niet werkt:

```bash
# Restore oude types.ts
mv src/integrations/supabase/types_backup_YYYYMMDD_HHMMSS.ts src/integrations/supabase/types.ts

# Rollback TimesheetApproval.tsx (via git)
git checkout HEAD -- src/pages/TimesheetApproval.tsx

# Restart dev server
npm run dev
```

## Success Criteria

Alle onderstaande moeten ✅ zijn:

- [ ] Reguliere uren + kosten zichtbaar per medewerker
- [ ] Overuren details zichtbaar met correcte percentages
- [ ] Machines zichtbaar met tarieven
- [ ] Totaaloverzicht klopt (uren + kosten)
- [ ] Rate cards hiërarchie werkt (PROJECT > CLIENT > GLOBAL)
- [ ] Geen console errors
- [ ] Goedkeuren functionaliteit werkt nog steeds
- [ ] PDF generatie werkt (indien getest)

## Rapporteer Issues

Als er problemen zijn, noteer:

1. **Wat deed je?** (stappen)
2. **Wat verwachtte je?** (expected)
3. **Wat gebeurde er?** (actual)
4. **Console errors?** (screenshot)
5. **Network response?** (JSON data)

Deel bevindingen met Claude voor verder troubleshooten!
