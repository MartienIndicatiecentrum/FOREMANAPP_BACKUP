# Dagstaat Beveiligingssysteem Setup

Dit document beschrijft hoe je het beveiligingssysteem voor dagstaten moet opzetten.

## Overzicht

Het systeem bevat:
- ✅ **Database code verificatie**: Codes worden opgeslagen in de database
- ✅ **2-stapsverificatie**: 6-cijferige verificatiecodes die 5 minuten geldig zijn
- ✅ **Uitgebreide inzage**: Detailweergave van dagstaten met alle informatie
- ✅ **Beveiligde acties**: Aanpassen, verwijderen en indienen met code verificatie

## Database Setup

### Stap 1: Voer SQL Script Uit

Ga naar je Supabase dashboard:
1. Open **SQL Editor**
2. Maak een nieuwe query
3. Kopieer de inhoud van `create-security-codes-table.sql`
4. Voer de query uit

Dit script maakt:
- **security_codes** tabel voor beveiligingscodes
- **two_factor_verifications** tabel voor 2FA codes
- **verify_security_code()** functie om codes te verifiëren
- **generate_2fa_code()** functie om 2FA codes te genereren
- **verify_2fa_code()** functie om 2FA codes te verifiëren

### Stap 2: Verifieer de Setup

Controleer of alles correct is aangemaakt:

```sql
-- Check security_codes table
SELECT * FROM public.security_codes;

-- Expected result: 1 row with code '1234'

-- Check functions
SELECT routine_name
FROM information_schema.routines
WHERE routine_schema = 'public'
AND routine_name IN ('verify_security_code', 'generate_2fa_code', 'verify_2fa_code');

-- Expected result: 3 rows
```

## Beveiligingscodes Beheren

### Default Code
De default beveiligingscode is: **1234**

### Nieuwe Code Toevoegen

```sql
INSERT INTO public.security_codes (code, description, is_active)
VALUES ('5678', 'Alternatieve beveiligingscode', true);
```

### Code Deactiveren

```sql
UPDATE public.security_codes
SET is_active = false
WHERE code = '1234';
```

### Code Wijzigen

```sql
UPDATE public.security_codes
SET code = '9999'
WHERE code = '1234';
```

## Hoe het Werkt

### Stap 1: Gebruiker Start Actie
Gebruiker klikt op "Aanpassen", "Verwijderen" of "Indienen" in de dagstaat detail view.

### Stap 2: Beveiligingscode Invoeren
1. Er verschijnt een dialoog met een invoerveld
2. Gebruiker voert beveiligingscode in (bijv. 1234)
3. Systeem controleert code via `verify_security_code()` functie

### Stap 3: 2FA Code Genereren
1. Als beveiligingscode correct is:
   - Systeem genereert 6-cijferige code via `generate_2fa_code()`
   - Code wordt opgeslagen in database met:
     - User ID
     - Action type (edit/delete/submit)
     - Timesheet ID
     - Expiry time (5 minuten)
   - Code wordt getoond aan gebruiker in toast en dialoog

### Stap 4: 2FA Code Verificeren
1. Gebruiker voert 6-cijferige code in
2. Systeem verifieert via `verify_2fa_code()` functie:
   - Controleert of code bestaat
   - Controleert of code niet verlopen is
   - Controleert of code nog niet gebruikt is
   - Markeert code als verified
3. Als succesvol: actie wordt uitgevoerd

## Componenten

### TimesheetList.tsx
- Toont overzicht van alle dagstaten
- Klikbare kaarten voor detail view
- "Bekijken" knop met oog icoon

### TimesheetDetail.tsx
- Uitgebreide detailweergave van dagstaat
- Beveiligde acties:
  - **Aanpassen**: Opens edit form (alleen DRAFT)
  - **Indienen**: Zet status op SUBMITTED (alleen DRAFT)
  - **Verwijderen**: Verwijdert dagstaat met alle entries
- 2-staps beveiligingssysteem

## Beveiligingsfeatures

### Database-Level Security
- ✅ RLS (Row Level Security) enabled
- ✅ Users kunnen alleen eigen 2FA codes zien
- ✅ Security codes worden geverifieerd via SECURITY DEFINER functie
- ✅ 2FA codes expiren automatisch na 5 minuten

### Application-Level Security
- ✅ Input validatie op beide codes
- ✅ UI disabled states voor ongeldige input
- ✅ Geen hardcoded codes (alles via database)
- ✅ Gebruiker ziet altijd duidelijke feedback

## Testen

### Test Beveiligingscode Verificatie

```javascript
// In browser console:
const { data, error } = await supabase.rpc('verify_security_code', {
  input_code: '1234'
});
console.log(data); // Should be true
```

### Test 2FA Code Generatie

```javascript
const { data, error } = await supabase.rpc('generate_2fa_code', {
  p_user_id: 'your-user-id',
  p_action_type: 'test',
  p_timesheet_id: null
});
console.log(data); // Should be 6-digit code
```

### Test 2FA Code Verificatie

```javascript
const { data, error } = await supabase.rpc('verify_2fa_code', {
  p_user_id: 'your-user-id',
  p_code: '123456', // Replace with actual code
  p_action_type: 'test',
  p_timesheet_id: null
});
console.log(data); // Should be true or false
```

## Troubleshooting

### Code wordt niet geaccepteerd
1. Controleer of code actief is:
   ```sql
   SELECT * FROM security_codes WHERE is_active = true;
   ```
2. Controleer RLS policies:
   ```sql
   SELECT * FROM pg_policies WHERE tablename = 'security_codes';
   ```

### 2FA Code verloopt te snel
De expiry tijd is 5 minuten. Verhoog indien nodig:
```sql
-- Update de generate_2fa_code functie
-- Wijzig: NOW() + INTERVAL '5 minutes'
-- Naar: NOW() + INTERVAL '10 minutes'
```

### Gebruiker ziet geen 2FA code
1. Controleer of toast notifications werken
2. Controleer browser console voor errors
3. Verifieer dat functie correct return waarde geeft

## Veiligheidsaanbevelingen

1. **Wijzig de default code**: De code '1234' is voor demo purposes
2. **Gebruik sterke codes**: Minimaal 6 karakters, mix van cijfers
3. **Roteren van codes**: Wijzig codes regelmatig
4. **Audit logs**: Overweeg logging toe te voegen aan 2FA verificaties
5. **Rate limiting**: Overweeg limiet op aantal verificatie pogingen

## Volgende Stappen

### Optionele Verbeteringen
- [ ] Email notificatie met 2FA code
- [ ] SMS verificatie als alternatief
- [ ] Audit log voor alle beveiligde acties
- [ ] Rate limiting op verificatie pogingen
- [ ] Multi-code support (verschillende codes voor verschillende acties)

## Support

Voor vragen of problemen, zie:
- Supabase documentatie: https://supabase.com/docs
- RLS guide: https://supabase.com/docs/guides/auth/row-level-security
