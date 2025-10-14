# Instructies voor het Aanmaken van Test Data

## Probleem
Je kunt geen afrekenstaten maken omdat er geen vergrendelde dagstaten in de database staan.

## Oplossing
Voer het **QUICK_SETUP.sql** script uit in de Supabase SQL Editor.

## Stappen

### 1. Open Supabase SQL Editor
1. Ga naar je Supabase Dashboard
2. Navigeer naar **SQL Editor** in het linker menu
3. Klik op **New Query**

### 2. Voer het Script Uit
1. Open het bestand `QUICK_SETUP.sql` in deze map
2. Kopieer de **volledige inhoud** van het bestand
3. Plak het in de SQL Editor
4. Klik op **Run** (▶️)

### 3. Wat Wordt Er Aangemaakt?

Het script maakt in 7 stappen:

**STEP 1: Basis masterdata**
- Client: "Demo Klant BV"
- Project: "Stadsbrug Renovatie" (code: SBR2025)
- Locaties: "Locatie Noord" en "Locatie Zuid"

**STEP 2: Personeel**
- Jan de Vries (Voorman)
- Kees Bakker (Machinist)
- Piet Smit (Grondwerker)
- Henk de Jong (Stratenmaker)
- Dirk Peters (ZZP Machinist)

**STEP 3: Machines**
- Graafmachine CAT 320 (uur tarief)
- Dumper Volvo A25 (uur tarief)
- Compactor Bomag (dag tarief)

**STEP 4: Tarieven**
- Voorman: €75/uur
- Machinist: €65/uur
- Grondwerker: €50/uur
- Stratenmaker: €55/uur
- Graafmachine: €120/uur of €800/dag
- Dumper: €90/uur of €600/dag
- Compactor: €80/uur of €550/dag

**STEP 5: Gebruiker Setup**
- Koppelt jouw auth user automatisch aan staff tabel
- Geeft je FOREMAN rol

**STEP 6: Dagstaten voor Week 42 (2025)**
- Maandag 13 oktober: 4 werkers, 2 machines, 32 uur
- Dinsdag 14 oktober: 5 werkers (incl. ZZP), 3 machines, 40 uur
- Woensdag 15 oktober: 4 werkers, 2 machines, 32 uur

Alle dagstaten hebben status **LOCKED** zodat ze kunnen worden gebruikt voor afrekenstaten.

**STEP 7: Verificatie**
- Toont een overzicht van de aangemaakte dagstaten

### 4. Controleer het Resultaat

Na het uitvoeren zie je onderaan de query output:
```
📋 VERIFICATION
date       | location       | entries | machines | hours | status
2025-10-13 | Locatie Noord  | 4       | 2        | 32.0  | LOCKED
2025-10-14 | Locatie Zuid   | 5       | 3        | 40.0  | LOCKED
2025-10-15 | Locatie Noord  | 4       | 2        | 32.0  | LOCKED
```

### 5. Test de Afrekenstaat Functie

1. Ga naar **Kantoorportaal** (Office)
2. Klik op tab **"Afrekenstaten"**
3. Selecteer:
   - Project: **Demo Klant BV - Stadsbrug Renovatie**
   - Jaar: **2025**
   - Week: **42**
4. Klik op **"Afrekenstaat Aanmaken"**

Je zou nu een afrekenstaat moeten kunnen aanmaken met:
- 13 timesheet entries (4+5+4)
- 7 machine usage records (2+3+2)
- Berekende kosten op basis van de tarieven

---

## Alternatieve Scripts

Als je problemen hebt met QUICK_SETUP.sql, zijn er alternatieven:

1. **SETUP_COMPLETE_TEST_DATA.sql** - Volledig script met gedetailleerde output
2. **ADD_TIMESHEETS_ONLY.sql** - Alleen dagstaten (als master data al bestaat)
3. **SIMPLE_INSERT.sql** - Eenvoudiger versie zonder procedural blocks

---

## Troubleshooting

### Foutmelding: "duplicate key value violates unique constraint"
Dit betekent dat sommige data al bestaat. Gebruik dan **ADD_TIMESHEETS_ONLY.sql** in plaats van QUICK_SETUP.sql.

### Foutmelding: "No users found!"
Je moet eerst een user aanmaken in Supabase Dashboard → Authentication → Users.

### Geen dagstaten zichtbaar na script
Controleer met deze query:
```sql
SELECT * FROM public.timesheets WHERE date BETWEEN '2025-10-13' AND '2025-10-19';
```

Als je geen resultaten ziet, is het script niet correct uitgevoerd.

---

## Hulp Nodig?

Als je problemen hebt:
1. Kopieer de foutmelding
2. Check of alle stappen zijn uitgevoerd
3. Controleer of je gebruiker FOREMAN rechten heeft
