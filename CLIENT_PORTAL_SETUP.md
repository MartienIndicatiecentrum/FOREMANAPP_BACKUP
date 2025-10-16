# Client Portal Setup Instructies

## Huidige Status

### ✅ Voltooid:
- Auth gebruiker aangemaakt in Supabase
  - Email: `klantportaal@test.nl`
  - Password: `klantportaal`
  - Auth User ID: `16b2da2b-1f97-420a-9420-9c17763068da`
- Client Portal login pagina (`/portal/login`)
- Client Portal Auth hook

### ⚠️ Vereist:
- Database tabellen moeten aangemaakt worden
- Registratie pagina moet geïmplementeerd worden

## Stap 1: Database Setup

### Optie A: Via Supabase SQL Editor (Snelste)

1. Open Supabase Dashboard: https://supabase.com/dashboard/project/vqypzyhqgszgzbhwhitz
2. Ga naar SQL Editor
3. Kopieer en voer uit: `setup_client_portal_quick.sql`

Dit script:
- Maakt `client_portal_users` tabel aan
- Maakt `client_access` tabel aan
- Configureert RLS policies
- Koppelt de test gebruiker aan een client

### Optie B: Via Migratie (Voor productie)

```bash
npx supabase db push
```

(Vereist database password)

## Stap 2: Test de Login

1. Start de development server:
   ```bash
   npm run dev
   ```

2. Navigeer naar: http://localhost:5173/portal/login

3. Log in met:
   - Email: `klantportaal@test.nl`
   - Password: `klantportaal`

## Stap 3: Registratie Functionaliteit

De registratie pagina is nu beschikbaar op `/portal/register` en biedt:

- Zelf-registratie voor nieuwe klanten
- Email verificatie
- Automatische koppeling aan bedrijf (client)
- Beveiligde registratie met wachtwoord sterkte validatie

### Registratie Flow:

1. Gebruiker vult registratieformulier in
2. Systeem maakt auth gebruiker aan
3. Systeem maakt client_portal_users record aan
4. Admin moet client_access handmatig toekennen (voor beveiliging)
5. Email verificatie verstuurd
6. Gebruiker kan inloggen na verificatie

## Volgende Stappen

1. **Voer database setup uit** (Optie A of B hierboven)
2. **Test de login** met test credentials
3. **Test de registratie** op `/portal/register`
4. **Configureer email templates** in Supabase voor verificatie emails
5. **Implementeer admin panel** voor client_access beheer

## Troubleshooting

### "Could not find table client_portal_users"
→ Run `setup_client_portal_quick.sql` in Supabase SQL Editor

### "Login fails"
→ Controleer of de test user bestaat in Supabase Auth dashboard

### "No client access"
→ Voer Step 3 van `setup_client_portal_quick.sql` opnieuw uit

## Beveiliging

- RLS policies actief op alle tabellen
- Rate limiting op login (zie `rate-limiter.ts`)
- Session monitoring (30 min idle timeout)
- Password strength validation
- Email verificatie vereist

## Admin Taken

Na registratie moet een admin:
1. Client_access record aanmaken via SQL of toekomstige admin UI:
   ```sql
   INSERT INTO public.client_access (client_portal_user_id, client_id)
   VALUES ('[user_id]', '[client_id]');
   ```

2. Of gebruik de kantoor applicatie om toegang te verlenen
