# Oplossing: Formulier Autosave + Overtime Database Fix

## Probleem Opgelost

1. ✅ **Formulier autosave**: Je ingevoerde gegevens verdwijnen niet meer als je vergeet de locatie te selecteren
2. ✅ **Duidelijke locatie validatie**: Locatie veld is nu duidelijk gemarkeerd als verplicht
3. ✅ **Overtime database fout**: Database kolom mismatch is opgelost

## Nieuwe Features

### 1. Automatisch Opslaan
- Het formulier wordt automatisch opgeslagen terwijl je typt
- Als je vergeet de locatie te selecteren, blijven al je gegevens behouden
- Een gele banner toont wanneer er opgeslagen gegevens zijn
- "Opnieuw beginnen" knop om opgeslagen data te wissen

### 2. Betere Validatie
- Locatie heeft een rode asterisk (*) om aan te geven dat het verplicht is
- Rode rand om het locatie veld als het leeg is
- Waarschuwingstekst "⚠️ Locatie is verplicht"
- Bij validatiefout scrollt het scherm naar het locatieveld

### 3. Vereenvoudigde Overtime
- Één overtime dag per medewerker (volgens database schema)
- Direct invullen zonder extra dialogen
- Automatisch berekening van toeslag (25%, 50%, of 100%)

## Database Migratie Uitvoeren

**BELANGRIJK**: Voor de overtime functionaliteit moet je eerst de database migratie uitvoeren:

### Stap 1: Open Supabase Dashboard
1. Ga naar [https://app.supabase.com](https://app.supabase.com)
2. Selecteer je project
3. Klik op "SQL Editor" in het linkermenu

### Stap 2: Voer Migratie Uit
1. Open het bestand `run-overtime-migration.sql`
2. Kopieer de hele inhoud
3. Plak in de SQL Editor
4. Klik op "Run" of druk op Ctrl+Enter

### Stap 3: Verifieer
De laatste query in het script toont de nieuwe kolommen:
- `overtime_enabled` (boolean)
- `overtime_day` (enum)
- `overtime_hours` (decimal)

Als je deze 3 kolommen ziet, is de migratie succesvol!

## Testen

1. **Test Autosave**:
   - Vul het formulier in zonder locatie te selecteren
   - Klik op "Indienen"
   - Zie de foutmelding
   - Controleer dat al je gegevens er nog zijn
   - Selecteer een locatie en dien opnieuw in

2. **Test Overtime**:
   - Voeg een medewerker toe
   - Vink "Overuren (optioneel)" aan
   - Selecteer een dag en aantal uren
   - Zie de automatische toeslag berekening
   - Bevestig de medewerker

## Technische Details

### Database Schema Wijzigingen
```sql
-- Nieuwe kolommen in timesheet_entries
overtime_enabled BOOLEAN DEFAULT false
overtime_day day_of_week (ENUM)
overtime_hours DECIMAL(5,2)
```

### Overtime Percentages
- Maandag - Vrijdag: +25%
- Zaterdag: +50%
- Zondag: +100%

### LocalStorage
Het formulier slaat data op in `localStorage` onder de key `timesheetFormData`.
Deze wordt automatisch gewist na succesvol opslaan/indienen.

## Bekende Beperkingen

- ~~Meerdere overtime dagen per medewerker~~ → Nu: één overtime dag per entry
- De oude `overtime_entries` array logica is vervangen door enkele velden

## Ondersteuning

Als je problemen hebt:
1. Check de browser console voor fouten
2. Verifieer dat de database migratie succesvol is uitgevoerd
3. Clear je browser cache en localStorage (`localStorage.clear()` in console)
