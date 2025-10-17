# Quick Fix - "Niet Ingelogd" Error

## 🔴 Probleem

Je ziet deze error:
```
Fout bij opslaan
Je bent niet ingelogd. Log opnieuw in en probeer nogmaals.
```

## ⚡ Snelle Oplossing (2 minuten)

### Stap 1: Maak een Test Account

**Via Supabase Dashboard** (Snelst):

1. Open Supabase Dashboard → Authentication → Users
2. Klik "Add User" → "Create new user"
3. Vul in:
   ```
   Email: test@voormanapp.dev
   Password: Test123!
   ✅ Auto Confirm User
   ```
4. Klik "Create User"

### Stap 2: Geef Role

1. Copy het `User ID` van de nieuwe user
2. Ga naar SQL Editor
3. Run deze query:
   ```sql
   -- Insert role voor nieuwe user
   INSERT INTO user_roles (user_id, role)
   VALUES ('[PASTE-USER-ID-HIER]', 'OFFICE')
   ON CONFLICT (user_id, role) DO NOTHING;

   -- Verify
   SELECT u.email, ur.role
   FROM auth.users u
   JOIN user_roles ur ON ur.user_id = u.id
   WHERE u.email = 'test@voormanapp.dev';
   ```

### Stap 3: Log In

1. **Ga naar**: http://localhost:8086/auth
2. **Log in met**:
   ```
   ```
3. **Klaar!** Je bent ingelogd

### Stap 4: Activeer Test Mode

1. Klik op "Test Mode" menu in header (oranje knop met 🧪)
2. OF ga naar: http://localhost:8086/?testMode=true

### Stap 5: Run Workflow

1. In de Test Mode Toggle panel
2. Klik **"⚡ Run Complete Workflow"**
3. Wacht 60 seconden
4. Klaar! 🎉

## 🎯 Alternatief: Gebruik Bestaand Account

Als je al een account hebt:

1. **Log in** met je normale account
2. **Check role**:
   ```sql
   SELECT role FROM user_roles
   WHERE user_id = auth.uid();
   ```
3. **Als geen role**, voeg toe:
   ```sql
   INSERT INTO user_roles (user_id, role)
   VALUES (auth.uid(), 'OFFICE');
   ```
4. **Refresh** de pagina
5. **Activeer test mode**
6. **Done!**

## ✅ Verificatie

Na deze stappen:

```sql
-- Check je account
SELECT
  u.id,
  u.email,
  ur.role,
  u.email_confirmed_at
FROM auth.users u
LEFT JOIN user_roles ur ON ur.user_id = u.id
WHERE u.email = 'test@voormanapp.dev';
```

Verwacht resultaat:
```
| id      | email                  | role   | email_confirmed_at |
|---------|------------------------|--------|-------------------|
| [uuid]  | test@voormanapp.dev    | OFFICE | 2025-01-17...     |
```

## 🚀 Nu Werkt Het!

Test mode gebruikt nu **jouw echte ingelogde account** voor alle database operaties. Dit is:
- ✅ Veilig (respecteert RLS policies)
- ✅ Realistisch (echte auth flow)
- ✅ Traceerbaar (audit trail)
- ✅ Production-ready testing

**Veel plezier met testen!** 🎉

---

## 📚 Meer Info

- Volledige setup: `TEST_MODE_SETUP.md`
- Gebruikershandleiding: `TEST_MODE_GUIDE.md`
- Automation guide: `AUTOMATED_WORKFLOW_GUIDE.md`
