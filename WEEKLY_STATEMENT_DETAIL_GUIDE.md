# Afrekenstaten Detail & Goedkeuringsflow - Gebruikshandleiding

## ✅ Implementatie Compleet

De detail view en goedkeuringsflow voor afrekenstaten is volledig geïmplementeerd met:
- Tab 1: Overzicht (samenvatting en totalen)
- Tab 2: Dagstaten lijst (breakdown per datum)
- Tab 3: Goedkeuren (met PIN 1234)

## 🎯 Hoe te gebruiken

### Stap 1: Afrekenstaten bekijken

1. Ga naar **Kantoorportaal** → **Afrekenstaten** tab
2. Je ziet een lijst met alle aangemaakte afrekenstaten
3. Elke afrekenstaat toont:
   - Week nummer en jaar
   - Project en klant
   - Totaal uren
   - Personeelskosten
   - Materieelkosten
   - Totaal incl. BTW
   - Status badge (Concept, Goedgekeurd, Verzonden, Betaald)

### Stap 2: Details inzien

1. Klik op de **"Details"** knop bij een afrekenstaat
2. Een dialog opent met **3 tabs**:

#### Tab 1: Overzicht
- Totaal uren, personeelskosten, materieelkosten
- Subtotaal
- BTW berekening (21%)
- Totaal incl. BTW

#### Tab 2: Dagstaten (X)
- Lijst van alle dagstaten in deze week
- Per dagstaat:
  - Datum en locatie
  - Medewerkers met functie en uren
  - Materieel met uren/dagen
- Toont **alleen LOCKED dagstaten** die in de week vallen

#### Tab 3: Goedkeuren
- **Alleen beschikbaar voor DRAFT afrekenstaten**
- Vraagt om autorisatiecode
- Na goedkeuring: status → APPROVED

### Stap 3: Afrekenstaat goedkeuren

1. Open details van een **DRAFT** afrekenstaat
2. Ga naar de **"Goedkeuren"** tab
3. Voer de autorisatiecode in: **`1234`**
4. Klik op **"Goedkeuren"**
5. Status verandert naar **APPROVED** (groen badge)
6. De lijst wordt automatisch ververst

## 🔐 Autorisatiecode

**PIN: `1234`**

- 4-cijferige code verplicht
- Alleen voor DRAFT afrekenstaten
- Na goedkeuring kan de tab niet meer gebruikt worden
- `approved_at` timestamp wordt opgeslagen in database

## 📊 Database Kolommen

```sql
-- weekly_statements tabel (kantoor schema)
status: 'DRAFT' | 'APPROVED' | 'SENT' | 'PAID'
approved_at: TIMESTAMP WITH TIME ZONE (NULL tot goedkeuring)
approved_by: UUID (reference naar profiles, optioneel)
```

## 🎨 Status Badges

- **Concept** (grijs): DRAFT status
- **Goedgekeurd** (groen): APPROVED status
- **Verzonden** (blauw): SENT status
- **Betaald** (primair): PAID status

## 🔄 Workflow

```
1. DRAFT
   ↓ (Details → Goedkeuren met PIN 1234)
2. APPROVED
   ↓ (Verzenden naar klant)
3. SENT
   ↓ (Betaling ontvangen)
4. PAID
```

## 🐛 Troubleshooting

### "Geen dagstaten gevonden voor deze week"

**Oorzaak**: Er zijn geen LOCKED timesheets tussen week_start en week_end

**Oplossing**:
```sql
-- Check welke dagstaten er zijn
SELECT date, status
FROM public.timesheets
WHERE date >= '[week_start]' AND date <= '[week_end]';

-- Vergrendel dagstaten
UPDATE public.timesheets
SET status = 'LOCKED'
WHERE date >= '[week_start]' AND date <= '[week_end]'
  AND status = 'SUBMITTED';
```

### "Tab Goedkeuren is disabled"

**Oorzaak**: Afrekenstaat heeft status APPROVED, SENT, of PAID

**Oplossing**: Alleen DRAFT afrekenstaten kunnen goedgekeurd worden

### "Ongeldige PIN"

**Oorzaak**: De ingevoerde code is niet `1234`

**Oplossing**: Voer de correcte code in: **1234**

## 📝 Code Locaties

- **Component**: `src/components/office/WeeklyStatementDetail.tsx`
- **Lijst**: `src/components/office/WeeklyStatementList.tsx`
- **Dialog**: Shadcn/ui Dialog component
- **Tabs**: Shadcn/ui Tabs component

## 🚀 Volgende Features (Toekomstig)

- [ ] PDF generatie van afrekenstaat
- [ ] Email verzenden naar klant
- [ ] Betaling registreren
- [ ] Historische wijzigingen tracken
- [ ] Multi-user approval (approved_by invullen)
- [ ] Custom autorisatiecode per gebruiker

## ✨ Succesvol Geïmplementeerd!

De complete detail view en goedkeuringsflow is nu operationeel. Test het uit:

1. Ga naar Afrekenstaten
2. Klik op Details bij een afrekenstaat
3. Bekijk de 3 tabs
4. Goedkeur een DRAFT afrekenstaat met PIN 1234

Geniet ervan! 🎉
