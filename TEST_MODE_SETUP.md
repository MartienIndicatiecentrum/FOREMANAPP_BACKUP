# Test Mode Setup - Eenmalige Configuratie

## 🎯 Wat Je Nodig Hebt

Test mode vereist een **echt gebruikersaccount** in de database omdat het échte database operaties uitvoert. Dit is nodig voor:
- ✅ Row Level Security (RLS) policies
- ✅ Foreign key constraints
- ✅ Audit trails
- ✅ Realistische testing

## 🚀 Quick Setup (5 minuten)

### Stap 1: Maak Test Accounts Aan

Je hebt minimaal **2 accounts** nodig voor de complete workflow:
1. **Foreman account** - voor dagstaat aanmaken
2. **Office account** - voor goedkeuren en administratie

### Optie A: Via Supabase Dashboard (Snelst)

1. **Open Supabase Dashboard**:
   ```
   https://supabase.com/dashboard/project/[YOUR_PROJECT_ID]/auth/users
   ```

2. **Create User: Foreman**:
   ```
   Email: test.foreman@voormanapp.test
   Password: Test123!
   Auto Confirm Email: ✅ JA
   ```

3. **Create User: Office**:
   ```
   Email: test.office@voormanapp.test
   Password: Test123!
   Auto Confirm Email: ✅ JA
   ```

4. **Wijs Rollen Toe**:

   Open SQL Editor en run:
   ```sql
   -- Get user IDs
   SELECT id, email FROM auth.users
   WHERE email LIKE '%voormanapp.test';

   -- Assign FOREMAN role
   INSERT INTO user_roles (user_id, role)
   VALUES ('[foreman-user-id]', 'FOREMAN');

   -- Assign OFFICE role
   INSERT INTO user_roles (user_id, role)
   VALUES ('[office-user-id]', 'OFFICE');
   ```

### Optie B: Via App Registratie

1. **Start app**:
   ```bash
   npm run dev
   ```

2. **Registreer Foreman account**:
   - Ga naar http://localhost:5173/auth
   - Klik "Nieuw account aanmaken"
   - Email: `test.foreman@voormanapp.test`
   - Wachtwoord: `Test123!`
   - Naam: `Test Voorman`

3. **Registreer Office account**:
   - Uitloggen
   - Herhaal voor office account
   - Email: `test.office@voormanapp.test`
   - Naam: `Test Kantoor`

4. **Update Rollen via SQL**:
   ```sql
   -- Find user IDs
   SELECT id, email,
          (SELECT role FROM user_roles WHERE user_id = auth.users.id) as current_role
   FROM auth.users
   WHERE email LIKE '%voormanapp.test';

   -- Update to OFFICE role
   UPDATE user_roles
   SET role = 'OFFICE'
   WHERE user_id = '[office-user-id]';
   ```

### Optie C: Via Supabase CLI (Development)

```bash
# Reset database (WARNING: verwijdert alle data!)
supabase db reset

# Run seed script
psql $DATABASE_URL << 'EOF'
-- Insert test users
INSERT INTO auth.users (
  email,
  encrypted_password,
  email_confirmed_at,
  raw_user_meta_data
) VALUES
  ('test.foreman@voormanapp.test',
   crypt('Test123!', gen_salt('bf')),
   now(),
   '{"full_name": "Test Voorman"}'),
  ('test.office@voormanapp.test',
   crypt('Test123!', gen_salt('bf')),
   now(),
   '{"full_name": "Test Kantoor"}')
RETURNING id, email;

-- Note the IDs and assign roles manually
EOF
```

## 📋 Verificatie

### Check of accounts werken:

```sql
-- Verify test users exist
SELECT
  u.id,
  u.email,
  ur.role,
  p.full_name
FROM auth.users u
LEFT JOIN user_roles ur ON ur.user_id = u.id
LEFT JOIN profiles p ON p.id = u.id
WHERE u.email LIKE '%voormanapp.test'
ORDER BY u.email;
```

**Verwacht resultaat**:
```
| id          | email                          | role    | full_name    |
|-------------|--------------------------------|---------|--------------|
| [uuid-1]    | test.foreman@voormanapp.test   | FOREMAN | Test Voorman |
| [uuid-2]    | test.office@voormanapp.test    | OFFICE  | Test Kantoor |
```

## 🎮 Test Mode Gebruiken

### Nu Je Accounts Hebt:

1. **Start app**:
   ```bash
   npm run dev
   http://localhost:5173/?testMode=true
   ```

2. **Log in met foreman account**:
   ```
   Email: test.foreman@voormanapp.test
   Password: Test123!
   ```

3. **Activeer test mode**:
   - Klik op "Test Mode" menu in header
   - OF klik op Test Mode card op landing page

4. **Run workflow**:
   - Klik "⚡ Run Complete Workflow"
   - Wacht 60 seconden
   - Done! 🎉

## 🔄 Workflow Stappen

De workflow gebruikt **jouw ingelogde account** voor alle operaties:

```
1. Project Setup
   → Gebruikt jouw account

2. Dagstaat Aanmaken
   → Gebruikt jouw account als foreman_id
   → Automatische test data

3. Goedkeuring
   → Gebruikt jouw account als approved_by
   → (ideaal: switch naar office account tussen stappen)

4. Afrekenstaat
   → Gebruikt jouw account als created_by

5. Opdrachtbon
   → Gebruikt jouw account als created_by

6. Klant Goedkeuring
   → Automatische approval
   → Mock signature
```

## 💡 Best Practices

### Voor Complete Workflow Testing:

**Optie 1: Eén Account (Quick Test)**
```bash
# Log in als OFFICE account
# Office kan alles doen:
# - Dagstaten indienen (als foreman)
# - Goedkeuren (als office)
# - Afrekenstaten maken
# - Opdrachtbonnen versturen
```

**Optie 2: Twee Accounts (Realistic Test)**
```bash
# Stap 1-2: Log in als FOREMAN
# Maak dagstaat
# Run workflow tot goedkeuring

# Stap 3-6: Log in als OFFICE
# Goedkeuren
# Afrekenstaat + Opdrachtbon
```

**Optie 3: Volledig Geautomatiseerd**
```bash
# Log in als OFFICE account
# Run complete workflow
# Alles gebeurt automatisch met één account
```

## 🔧 Troubleshooting

### "Geen gebruiker gevonden - log opnieuw in"

**Probleem**: Je bent niet ingelogd
**Oplossing**: Log in met een test account eerst

### "Permission denied for table..."

**Probleem**: RLS policies blokkeren access
**Oplossing**: Zorg dat je account de juiste rol heeft (FOREMAN of OFFICE)

```sql
-- Check role
SELECT role FROM user_roles WHERE user_id = auth.uid();

-- Add role if missing
INSERT INTO user_roles (user_id, role)
VALUES (auth.uid(), 'OFFICE');
```

### "Project not found"

**Probleem**: Er is nog geen test project
**Oplossing**: Workflow runner maakt automatisch een project aan

### "Workflow failed at step X"

**Probleem**: Database error
**Oplossing**: Check browser console voor details

## 📊 Test Data Cleanup

### Na veel tests, cleanup test data:

```sql
-- Delete test timesheets
DELETE FROM timesheets
WHERE notes ILIKE '%automatisch gegenereerde test%';

-- Delete test projects
DELETE FROM projects
WHERE name ILIKE '%test project%';

-- Delete test work orders
DELETE FROM work_orders
WHERE client_email = 'test.client@voormanapp.test';

-- OR: Complete reset
supabase db reset
```

## 🎓 Tips

1. **Office account is flexibel**: Heeft toegang tot alles
2. **Foreman account beperkt**: Kan alleen dagstaten maken
3. **Test data is gelabeld**: Makkelijk te herkennen
4. **Console logging**: Volg progress in browser console
5. **Reset tussen tests**: Use reset button in Test Mode Toggle

## 🔒 Veiligheid

✅ **Production safe**: Test mode disabled in productie
✅ **Real auth**: Gebruikt echte Supabase authenticatie
✅ **RLS compliant**: Respecteert alle security policies
✅ **Test data labeled**: Duidelijk herkenbaar
✅ **Cleanup ready**: Makkelijk te verwijderen

## ✨ Nu Ben Je Klaar!

Je hebt nu:
✅ Test accounts aangemaakt
✅ Rollen toegewezen
✅ Accounts geverifieerd
✅ Test mode geactiveerd
✅ Eerste workflow gedraaid

**Geniet van de geautomatiseerde testing!** 🚀
