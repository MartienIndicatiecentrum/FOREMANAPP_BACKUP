# 🚀 Database Setup - Eenvoudige Instructies

## ✅ Wat je zojuist hebt ontdekt

De diagnose bevestigde: **De `timesheet_entries` tabel bestaat niet.**

Dit betekent dat je de complete database setup moet uitvoeren.

## 📝 Eenvoudige Stappen

### Optie 1: Eén Groot Script (Aanbevolen voor nieuwe/test databases)

1. **Open het bestand**: `complete-database-setup-with-header.sql`

2. **Kopieer ALLES** (Ctrl+A, Ctrl+C)

3. **Ga naar Supabase**:
   - Open [Supabase Dashboard](https://app.supabase.com)
   - Selecteer je project "Voormanregistratieapp"
   - Klik op "SQL Editor" in het linkermenu

4. **Plak en Run**:
   - Plak de SQL (Ctrl+V)
   - Klik "Run" (groene knop rechtsonder)
   - Wacht 10-30 seconden

5. **Verifieer**:
   ```sql
   -- Plak dit in een nieuwe query:
   SELECT table_name
   FROM information_schema.tables
   WHERE table_schema = 'public'
   ORDER BY table_name;
   ```
   Je zou nu ~20 tabellen moeten zien!

### Optie 2: Via Supabase CLI (Voor gevorderden)

Als je al weet hoe Supabase CLI werkt:

```bash
cd "C:\COMPASS ENG VERCEL BUILD\VOORMANAPP\build-work-flow"
supabase link --project-ref jhplvrweyvwymaygtpgd
supabase db push
```

Dit voert automatisch alle migraties uit.

## ⚠️ Belangrijk

### Heb je al data in de database?

- **JA** → **MAAK EERST EEN BACKUP!**
  - Ga naar Supabase → Database → Backups
  - Of gebruik: `supabase db dump > backup.sql`

- **NEE** (nieuwe/test database) → Ga direct verder met Optie 1!

## ✨ Na de Setup

Als alles succesvol is, voer deze verificatie uit:

```sql
-- Check overtime kolommen
SELECT column_name, data_type
FROM information_schema.columns
WHERE table_name = 'timesheet_entries'
  AND column_name IN ('overtime_enabled', 'overtime_day', 'overtime_hours');
```

Je zou 3 rijen moeten zien! Dan werkt de app perfect.

## 🎯 Volgende Stap

Na de setup:
1. Ga naar je app op `http://localhost:8080`
2. Log in als foreman
3. Probeer een dagstaat te maken
4. Het formulier autosave werkt nu!
5. Overtime functionaliteit is beschikbaar!

## ❓ Problemen?

**"ERROR: type already exists"**
→ Normaal! Het script skipt bestaande objecten

**"ERROR: relation already exists"**
→ Perfect! Betekent dat de tabel al bestaat

**Andere fouten?**
→ Kopieer de foutmelding en laat het me zien

## 📊 Wat wordt er aangemaakt?

Het script maakt aan:
- ✅ Alle basis tabellen (clients, projects, locations, staff, etc.)
- ✅ Timesheet systeem (timesheets, timesheet_entries, machine_usage)
- ✅ Rate card systeem
- ✅ Weekly statements en invoicing
- ✅ ZZP invoice management
- ✅ **OVERTIME support!** ← Dit is nieuw!
- ✅ Alle RLS policies voor beveiliging
- ✅ Database functies en triggers

Total: ~20 tabellen, 50+ RLS policies, 15+ functies

---

**Klaar om te starten? Open `complete-database-setup-with-header.sql` en volg de stappen!** 🚀
